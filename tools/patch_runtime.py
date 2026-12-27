#!/usr/bin/env python3
"""Fix Clickteam Fusion 2.5 HTML5 Runtime.js bugs. Re-run after every Fusion build.

    python patch_runtime.py path/to/src/Runtime.js

Keeps the original as Runtime.js.bak. Running it twice is harmless.
"""
import re
import shutil
import sys

MARK = "/* runtime-fixes applied */"


def sub(src, label, pattern, repl, count):
    """Replace exactly `count` matches, or stop without writing anything."""
    out, n = re.subn(pattern, repl, src)
    if n != count:
        sys.exit(f"'{label}': expected {count} match(es), found {n}. Nothing was changed.")
    print(f"  fixed: {label}")
    return out


def patch(src):
    # 1. One undecodable sound left the loader waiting forever.
    src = sub(
        src, "loading hang on a bad sound",
        r'console\.log\("Sound Error, name: "\+cSound\.name\+ " and error: " \+ e\.message\);',
        lambda m: (
            'console.log("Sound Error, name: " + cSound.name + ", file number: " + cSound.handle'
            ' + ", error: " + (e && e.message));\r\n'
            '\t\t\t\t\t\t\tcSound.buffer = that.context.createBuffer(1, 1, 22050); // silent stand-in\r\n'
            '\t\t\t\t\t\t\tcSound.response = null;\r\n'
            '\t\t\t\t\t\t\tthat.app.dataHasLoaded(cSound);\r\n'
            '\t\t\t\t\t\t\tthat.decoding = false;'
        ),
        1,
    )

    # 2. Regaining focus un-paused a frame that was still loading, then it crashed.
    src = sub(
        src, "crash after switching window during loading",
        r'(if \(this\.bStoppedFocus\)\s*\{\s*)this\.run\.resume\(\);',
        r'\1if (!this.loading) this.run.resume();',
        1,
    )

    # 3. Ink effects were written to a property the canvas ignores.
    src = sub(
        src, "Add ink effect ignored",
        r'context\.composite\b', 'context.globalCompositeOperation', 4,
    )
    #    Canvas "xor" is not a bitwise XOR and would punch holes; "difference" is closer.
    src = sub(
        src, "XOR approximation",
        r'context\.globalCompositeOperation = "xor";',
        'context.globalCompositeOperation = "difference";',
        1,
    )
    #    The "same effect as last time" shortcut goes stale after restore() or a reset.
    src = sub(
        src, "stale ink effect cache",
        r'if \(effect == this\.oldEffect && effectParam == this\.oldEffectParam\)\s*return;',
        '',
        1,
    )

    # 4. Unquoted font names with no fallback ended up as Times.
    face = """'"' + this.lfFaceName + '", Arial, sans-serif'"""
    src = sub(src, "font fallback (objects)", r'result \+= this\.lfFaceName;',
              lambda m: f"result += {face};", 1)
    src = sub(src, "font fallback (banks)", r'this\.font \+= this\.lfFaceName;',
              lambda m: f"this.font += {face};", 1)
    return src


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for path in sys.argv[1:]:
        print(path)
        with open(path, encoding="utf-8", newline="") as f:
            src = f.read()
        if MARK in src:
            print("  already patched")
            continue
        out = patch(src) + "\r\n" + MARK + "\r\n"
        shutil.copyfile(path, path + ".bak")
        with open(path, "w", encoding="utf-8", newline="") as f:
            f.write(out)


if __name__ == "__main__":
    main()
