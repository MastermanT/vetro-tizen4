'use strict';

// Remote control for Vetro: key injection through /usr/bin/input_keyevent
// on the Q80A. The tool forwards the key NAME to
// enlightenment over D-Bus (org.enlightenment.wm Test.EventKey), so keys are
// X keysyms — XF86* names from the TV keyrouter config plus standard X
// keysyms for navigation and digits. KEY_* input-code names are silently
// ignored by the TV.

var KEYS = [
    // volume & mute
    'XF86AudioRaiseVolume', 'XF86AudioLowerVolume', 'XF86AudioMute',
    // power
    'XF86PowerOff',
    // navigation (standard X keysyms)
    'Up', 'Down', 'Left', 'Right', 'Return',
    // TV keys (keyrouter names)
    'XF86Back', 'XF86Home', 'XF86Menu', 'XF86Info', 'XF86Exit',
    // channels / guide
    'XF86ChannelList', 'XF86ChannelGuide', 'XF86DiscretSourceTV',
    // direct input selection (XF86DiscretHDMI3 verified on the Q80A)
    'XF86DiscretHDMI1', 'XF86DiscretHDMI2', 'XF86DiscretHDMI3', 'XF86DiscretHDMI4',
    // digits (standard X keysyms)
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
    // playback
    'XF86AudioPlay', 'XF86AudioPause', 'XF86AudioStop',
    // the remote's single Play/Pause key (code 244; web apps read it as MediaPlayPause)
    'XF86PlayBack',
    'XF86AudioNext', 'XF86AudioPrev', 'XF86AudioRewind', 'XF86AudioForward'
];

var KEY_SET = {};
KEYS.forEach(function (k) { KEY_SET[k] = true; });

// Tizen 4 (Kant-M2) sets have no /usr/bin/input_keyevent: a key goes through
// the small /dev/uinput helper in native/uinput (uinject.dll) run by the TV's
// own corerun when that tool is missing. Its numbers are Tizen's keymap codes
// (keycode - 8): volume up/down/mute are 68/67/66 and Home is 63, not the
// Linux evdev ones (113..115 are NoSymbol there).
var fs = require('fs');
var path = require('path');
var UINPUT_CODES = {
    XF86AudioRaiseVolume: 68, XF86AudioLowerVolume: 67, XF86AudioMute: 66,
    XF86AudioPlay: 200, XF86AudioPause: 201, XF86AudioStop: 166,
    XF86PlayBack: 244, XF86AudioRewind: 168, XF86AudioForward: 519,
    XF86AudioNext: 208, XF86AudioPrev: 518,
    XF86PowerOff: 116, XF86Home: 63, XF86Back: 1, XF86Exit: 174,
    XF86Menu: 396, XF86SysMenu: 125, XF86Info: 188,
    XF86ChannelList: 65, XF86ChannelGuide: 130,
    XF86DiscretSourceTV: 376, XF86DiscretHDMI1: 363, XF86DiscretHDMI2: 364,
    XF86DiscretHDMI3: 365, XF86DiscretHDMI4: 380,
    Up: 103, Down: 108, Left: 105, Right: 106, Return: 28,
    '0': 11, '1': 2, '2': 3, '3': 4, '4': 5, '5': 6, '6': 7, '7': 8, '8': 9, '9': 10
};
var UINPUT_DLL = path.join(__dirname, '..', 'native', 'uinput', 'uinject.dll');
var UINPUT_RUN = '/usr/share/dotnet/corerun -c /usr/share/dotnet/shared/Microsoft.NETCore.App/2.0.0 ' + UINPUT_DLL + ' ';
var UINPUT = !fs.existsSync('/usr/bin/input_keyevent') && fs.existsSync(UINPUT_DLL) && fs.existsSync('/usr/share/dotnet/corerun');

function injectCommand(key) {
    if (!KEY_SET[key]) return null;
    if (UINPUT && Object.prototype.hasOwnProperty.call(UINPUT_CODES, key)) return UINPUT_RUN + UINPUT_CODES[key];
    return '/usr/bin/input_keyevent ' + key;
}

var LAN_KEYS = {KEY_TV:'XF86DiscretSourceTV',KEY_HDMI1:'XF86DiscretHDMI1',KEY_HDMI2:'XF86DiscretHDMI2',KEY_HDMI3:'XF86DiscretHDMI3',KEY_HDMI4:'XF86DiscretHDMI4',KEY_HOME:'XF86Home',KEY_RETURN:'XF86Back',KEY_EXIT:'XF86Exit',KEY_UP:'Up',KEY_DOWN:'Down',KEY_LEFT:'Left',KEY_RIGHT:'Right',KEY_ENTER:'Return',KEY_VOLUP:'XF86AudioRaiseVolume',KEY_VOLUMEUP:'XF86AudioRaiseVolume',KEY_VOLDOWN:'XF86AudioLowerVolume',KEY_VOLUMEDOWN:'XF86AudioLowerVolume',KEY_MUTE:'XF86AudioMute',KEY_PLAY:'XF86AudioPlay',KEY_PAUSE:'XF86AudioPause',KEY_STOP:'XF86AudioStop',KEY_PLAYPAUSE:'XF86PlayBack',KEY_REWIND:'XF86AudioRewind',KEY_FF:'XF86AudioForward'};
function nativeKey(key) {return KEY_SET[key] ? key : LAN_KEYS[key] || null;}
module.exports = { nativeKey:nativeKey, KEYS: KEYS, injectCommand: injectCommand };
