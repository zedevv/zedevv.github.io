(function () {
    "use strict";

    var DEFAULT_VOLUME = 0.2;               // 0 = silent, 1 = as loud as the game was
    var STORE_KEY = "desolate-tweaks.volume";

    var volume = DEFAULT_VOLUME;
    try {
        var saved = parseFloat(window.localStorage.getItem(STORE_KEY));
        if (saved >= 0 && saved <= 1) volume = saved;
    } catch (e) { /* storage blocked: keep the default */ }

    var listeners = [];                     // called when the volume changes

    function setVolume(v) {
        volume = v;
        listeners.forEach(function (f) { f(); });
        try { window.localStorage.setItem(STORE_KEY, String(v)); } catch (e) { }
    }

    /* ---- Web Audio: send everything bound for the speakers through one gain node ---- */
    var AudioNodeType = window.AudioNode;
    if (AudioNodeType) {
        var connect = AudioNodeType.prototype.connect;
        var disconnect = AudioNodeType.prototype.disconnect;
        var masters = new WeakMap();        // AudioContext -> GainNode

        var isSpeakers = function (node, target) {
            var ctx = node.context;
            return !!target && !!ctx && target === ctx.destination &&
                !(window.OfflineAudioContext && ctx instanceof window.OfflineAudioContext);
        };

        var masterFor = function (ctx) {
            var gain = masters.get(ctx);
            if (!gain) {
                gain = ctx.createGain();
                gain.gain.value = volume;
                connect.call(gain, ctx.destination);
                masters.set(ctx, gain);
                listeners.push(function () { gain.gain.value = volume; });
            }
            return gain;
        };

        AudioNodeType.prototype.connect = function (target) {
            if (!isSpeakers(this, target)) return connect.apply(this, arguments);
            var args = Array.prototype.slice.call(arguments);
            args[0] = masterFor(this.context);
            connect.apply(this, args);
            return target;
        };

        AudioNodeType.prototype.disconnect = function (target) {
            if (!isSpeakers(this, target)) return disconnect.apply(this, arguments);
            var args = Array.prototype.slice.call(arguments);
            args[0] = masterFor(this.context);
            return disconnect.apply(this, args);
        };
    }

    /* ---- <audio> and <video> elements ---- */
    var Media = window.HTMLMediaElement;
    var native = Media && Object.getOwnPropertyDescriptor(Media.prototype, "volume");
    if (native && native.set) {
        var wanted = new WeakMap();         // element -> volume the game asked for
        var viaWebAudio = new WeakSet();    // already scaled by the gain node above
        var hooked = new WeakSet();
        var playing = new Set();

        var wantedFor = function (el) { return wanted.has(el) ? wanted.get(el) : 1; };
        var apply = function (el) {
            native.set.call(el, wantedFor(el) * (viaWebAudio.has(el) ? 1 : volume));
        };

        Object.defineProperty(Media.prototype, "volume", {
            configurable: true,
            enumerable: native.enumerable,
            get: function () { return wantedFor(this); },
            set: function (v) {
                native.set.call(this, v);   // throws on bad values, as it normally would
                wanted.set(this, Number(v));
                apply(this);
            }
        });

        var play = Media.prototype.play;
        Media.prototype.play = function () {
            var el = this;
            apply(el);
            playing.add(el);
            if (!hooked.has(el)) {
                hooked.add(el);
                var forget = function () { if (el.paused || el.ended) playing.delete(el); };
                el.addEventListener("pause", forget);
                el.addEventListener("ended", forget);
            }
            return play.apply(el, arguments);
        };

        var Context = window.AudioContext || window.webkitAudioContext;
        if (Context && Context.prototype.createMediaElementSource) {
            var makeSource = Context.prototype.createMediaElementSource;
            Context.prototype.createMediaElementSource = function (el) {
                var source = makeSource.call(this, el);
                viaWebAudio.add(el);
                apply(el);
                return source;
            };
        }

        listeners.push(function () { playing.forEach(apply); });
    }

    /* ---- page: black background, only the game, controls in the corner ---- */
    function force(el, styles) {
        Object.keys(styles).forEach(function (k) { el.style.setProperty(k, styles[k], "important"); });
    }

    function cleanPage() {
        var canvas = document.getElementById("MMFCanvas") || document.querySelector("canvas");
        if (!canvas) return;

        // Hide the template's header and footer, and strip the frame around the game.
        for (var el = canvas; el && el !== document.body; el = el.parentElement) {
            var parent = el.parentElement;
            Array.prototype.forEach.call(parent.children, function (other) {
                if (other !== el && !/^(SCRIPT|STYLE|LINK)$/.test(other.tagName)) {
                    force(other, { display: "none" });
                }
            });
            force(parent, {
                display: "flex", "align-items": "center", "justify-content": "center",
                width: "100%", height: "100%", "max-width": "none", "max-height": "none",
                margin: "0", padding: "0", border: "0", "border-radius": "0",
                "box-shadow": "none", background: "#000", overflow: "hidden"
            });
        }
        force(document.documentElement, {
            width: "100%", height: "100%", margin: "0", padding: "0", background: "#000", overflow: "hidden"
        });
        // No CSS scaling here: Fusion does its own, and stretching the canvas would misplace clicks.
        force(canvas, { flex: "none", border: "0", padding: "0", margin: "0" });
    }

    /* ---- fill the window, keeping the game's shape (16:9, 4:3, ...) ---- */
    // Uses Fusion's own scaling, so clicks stay lined up with what you see.
    function fitToWindow() {
        var canvas = document.getElementById("MMFCanvas") || document.querySelector("canvas");
        if (!canvas) return;

        var timer = window.setInterval(function () {
            var app = canvas.application;           // set once the runtime has read the game
            if (!app) return;
            window.clearInterval(timer);

            var resize = app.resizeCanvas;
            app.resizeCanvas = function () {
                this.gaFlags |= 0x0010 | 0x0004;    // stretch to window, keep aspect ratio
                this.scaleX = 0;                    // always re-apply the canvas size
                resize.call(this);
                force(this.canvas, {
                    position: "fixed",
                    left: Math.floor((window.innerWidth - this.canvas.width) / 2) + "px",
                    top: Math.floor((window.innerHeight - this.canvas.height) / 2) + "px"
                });
            };
            app.resizeCanvas();
        }, 100);
    }

    function addControls() {
        var panel = document.createElement("div");
        panel.id = "desolate-controls";
        panel.style.cssText = "position:fixed;top:8px;right:8px;z-index:2147483647;display:none;" +
            "align-items:center;gap:8px;padding:6px 10px;border-radius:6px;" +
            "background:rgba(20,20,20,.85);color:#fff;font:13px sans-serif;";

        var label = document.createElement("span");
        label.textContent = "Volume";

        var slider = document.createElement("input");
        slider.type = "range";
        slider.min = "0";
        slider.max = "100";
        slider.value = String(Math.round(volume * 100));
        slider.tabIndex = -1;
        slider.setAttribute("aria-label", "Volume");
        slider.style.width = "100px";
        slider.addEventListener("input", function () { setVolume(slider.value / 100); });
        // give the keyboard back to the game
        slider.addEventListener("change", function () { slider.blur(); });

        var button = document.createElement("button");
        button.type = "button";
        button.textContent = "Fullscreen";
        button.tabIndex = -1;
        button.addEventListener("click", function () {
            button.blur();
            var root = document.documentElement;
            var request = root.requestFullscreen || root.webkitRequestFullscreen;
            if (document.fullscreenElement || document.webkitFullscreenElement) {
                (document.exitFullscreen || document.webkitExitFullscreen).call(document);
            } else if (request) {
                request.call(root);
            }
        });

        panel.appendChild(label);
        panel.appendChild(slider);
        panel.appendChild(button);

        // keep clicks on the panel from also clicking in the game
        ["mousedown", "mouseup", "click", "touchstart", "touchend", "pointerdown", "pointerup"]
            .forEach(function (type) {
                panel.addEventListener(type, function (e) { e.stopPropagation(); });
            });
        document.body.appendChild(panel);

        var timer = 0;
        function reveal(x, y) {
            if (x > window.innerWidth - 320 && y < 70) {
                window.clearTimeout(timer);
                timer = 0;
                panel.style.display = "flex";
            } else if (panel.style.display !== "none" && !timer) {
                timer = window.setTimeout(function () { panel.style.display = "none"; timer = 0; }, 1200);
            }
        }
        window.addEventListener("mousemove", function (e) { reveal(e.clientX, e.clientY); }, true);
        window.addEventListener("touchstart", function (e) {
            reveal(e.touches[0].clientX, e.touches[0].clientY);
        }, true);
    }

    function start() {
        cleanPage();
        addControls();
        fitToWindow();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();

/*
 * Save when the page is closed, refreshed or hidden.
 * The Desolate Hope saves when you leave an area, and closing a tab never gets that far,
 * so this runs the area's own save call on the way out. Screens without one are left alone.
 * Relies on the uncompressed (HTML5 Development) runtime's names.
 */
(function () {
    "use strict";
    var END_OF_FRAME = (-2 << 16) | 0xFFFD;
    var SAVE_ALL = ((80 + 29) << 16) | 32;      // GStoreX "save all (binary)"

    function save() {
        var canvas = document.getElementById("MMFCanvas");
        var app = canvas && canvas.application;
        if (!app || app.loading || !app.run || !app.run.rhEvtProg) return;
        // The intro marks itself as seen as soon as it starts, so saving in the middle
        // of it would skip the rest next time. Leave cinematics to the game.
        if (app.frame && app.frame.frameName === "cinematic") return;

        var program = app.run.rhEvtProg;
        var lines = program.events || [];
        for (var n = 0; n < lines.length; n++) {
            var events = lines[n] && lines[n].evgEvents;
            if (!events || !events.length || events[0].evtCode !== END_OF_FRAME) continue;
            for (var i = lines[n].evgNCond; i < events.length; i++) {
                if (events[i].evtCode !== SAVE_ALL) continue;
                program.rh2EventCount++;
                program.rh2ActionCount++;
                events[i].execute(app.run);
            }
        }
    }

    function trySave() {
        try { save(); } catch (e) { console.log("autosave failed: " + e); }
    }

    window.addEventListener("pagehide", trySave);
    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") trySave();
    });
})();
