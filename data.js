var LINKS = [
  { text: "My GitHub", url: "https://github.com/zedevv" },
  { text: "CTF Extension Source", url: "https://github.com/zedevv/CTF-Extensions-Source" },
  { text: "MFX Fusion Decompiler", url: "https://github.com/zedevv/MFX-Fusion-Decompiler" }
];

var VIDEOS = [
  { video: "videos/kspmodprogress2.mp4", desc: "2.1.27 | Live weather added along with cloud type interpolation smoothing and fixed an issue in the Space Center scene that GRINDED my FPS to a halt, some rough edges that I'll smooth out" },
  { video: "videos/kspmodprogress.mp4", desc: "1.1.27 | Working on a Kerbal Space Program mod that fetches data from a repository and a plain infrared EUMETSAT map (slightly modified) and loads in it into KSP! Happy new years!!" },
  { video: "videos/bartbash.mp4", desc: "31.12.26 | Bart Bash fully recoded in HTML5, done this in roughly 2-3 hours, and also Happy New Years!!!!" }
];

var TABS = {
  home: { title: "Home",
    welcome: "hi! wonderful warm welcomes to my website where I put downloads for my tools, programs, ports and whatnot ;)",
    heading: "Current focus on stuff:",
  focus: [
      "updating MFXFD so it can do its job more effectively",
      "decompiling much more CTF extensions",
      "A Kerbal Space Program mod able to stream in live cloud data into the game. (If this doesn't work, I'll scrub this off the board)",
      "making more stuff :DD"
    ],
    goodbye: "enjoy the stay! ;))",
    sneak: { heading: "project sneak peaks" } },
  webports: { title: "Ports", items: [
    { name: "TDH", icon: "icon/tdh.png", about: "A webport of one of Scott Cawthons games; The Desolate Hope", repo: "https://github.com/zedevv/The-Desolate-Ports", play: "TDHWeb/" },
    { name: "TDR", icon: "icon/tdr.png", about: "A webport of one of Scott Cawthons games; The Desolate Room", repo: "https://github.com/zedevv/The-Desolate-Ports", play: "TDRWeb/" },
    { name: "Bart Bash", icon: "icon/bartbash.png", about: "Rewritten port of Bart Bash (Uncanny Cat Golf version) in HTML5", repo: "https://github.com/zedevv/BBHTML5", play: "Bart-Bash/" }
  ] },
  tools: { title: "Tools", items: [
    { name: "MFA image checker", icon: "icon/html.png", about: "Finds images in an .mfa that are stored a couple bytes shorter than what CTF expected due to CTF running off with the data of the transparency layer, breaking HTML5 exports. Able to be opened and used in your browser.", repo: "https://github.com/zedevv/zedevv.github.io/tree/main/tools", download: "downloads/mfa-image-check.zip" },
    { name: "patch_runtime.py", icon: "icon/pylogo.png", about: " Python Script used to block CTF 2.5 from overwriting the old Runtime.js incase you have to revert along with fixing bugs found in Runtime.js", repo: "https://github.com/zedevv/zedevv.github.io/tree/main/tools", download: "downloads/patch_runtime.zip" },
    { name: "MFXFD", icon: "icon/mfxfd.png", about: "Program able to decompile .mfx files (CTF Extensions) back into their source, constantly getting updated. Check the Repository to learn how to install it.", repo: "https://github.com/zedevv/MFX-Fusion-Decompiler", download: "downloads/MFXFD.zip" },
  ] },
  extensions: { title: "CTF Extensions", items: [
    { name: "Global Store X/gstorex", icon: "icon/gstorex.png", about: "Global lists of integers, strings, booleans and shorts, shared by every object, with saving and loading.", repo: "https://github.com/zedevv/Clickteam-Extensions-SDK", download: "downloads/gstorex.zip" },
    { name: "Ultimate Fullscreen", icon: "icon/ultimatefullscreen.png", about: "Switches the game between windowed and fullscreen, with stretch options and events when it changes.", repo: "https://github.com/zedevv/Clickteam-Extensions-SDK", download: "downloads/ultimatefullscreen.zip" },
    { name: "Mouse object/kcmouse", icon: "icon/kcmouse.png", about: "Reads and sets the mouse cursor's position on screen, and measures how far it has moved.", repo: "https://github.com/zedevv/Clickteam-Extensions-SDK", download: "downloads/kcmouse.zip" },
    { name: "Text Blitter/txtblt", icon: "icon/txtblt.png", about: "Draws text using bitmap fonts, with animation effects.", repo: "https://github.com/zedevv/Clickteam-Extensions-SDK", download: "downloads/txtblt.zip" },
    { name: "INIPlusPlus", icon: "icon/INI++15.png", about: "Reads and writes INI files, with search, undo/redo, compression and encryption. Source is from the clickteam-plugin project.", repo: "https://github.com/clickteam-plugin/IniPlusPlus", download: "downloads/INI++15.zip" },
    { name: "Window Control/kcwctrl", icon: "icon/kcwctrl.png", about: "Allows you to control/resize the application window on your display", repo: "https://github.com/zedevv/Clickteam-Extensions-SDK", download: "downloads/kcwctrl.zip" }
  ] }
};
