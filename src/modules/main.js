// ------------------------------------------------------------------------------------------------
// Entry point of Volante. The build (scripts/build.mjs) bundles this file and everything it imports
// into the page with esbuild.
//
// Every module only declares things when it is loaded; what it does at start (building the panel,
// wiring buttons, reading saved settings) is in its init(). Here the init() functions run one after
// the other, in the order the app has always started in.
// ------------------------------------------------------------------------------------------------

import { init as synthState } from "./instruments/synth/state.js";
import { init as audioEngine } from "./audio/engine.js";
import { init as synthPanel } from "./instruments/synth/panel.js";
import { init as synthTransport } from "./instruments/synth/transport.js";
import { init as synthSteps } from "./instruments/synth/steps.js";
import { init as synthWheels } from "./instruments/synth/wheels.js";
import { init as synthKeyboard } from "./instruments/synth/keyboard.js";
import { init as uiDock } from "./ui/dock.js";
import { init as synthAutosave } from "./instruments/synth/autosave.js";
import { init as drumpadPrograms } from "./instruments/drumpad/programs.js";
import { init as drumpadPads } from "./instruments/drumpad/pads.js";
import { init as drumpadEdit } from "./instruments/drumpad/edit.js";
import { init as drumpadProgramList } from "./instruments/drumpad/program-list.js";
import { init as uiScreens } from "./ui/screens.js";
import { init as drumpadEffects } from "./instruments/drumpad/effects.js";
import { init as drumpadScenes } from "./instruments/drumpad/scenes.js";
import { init as midiMap } from "./midi/map.js";
import { init as midiInput } from "./midi/input.js";
import { init as midiReset } from "./midi/reset.js";
import { init as poly8Engine } from "./instruments/poly8/engine.js";
import { init as poly8Panel } from "./instruments/poly8/panel.js";
import { init as poly8Programs } from "./instruments/poly8/programs.js";
import { init as poly8Keyboard } from "./instruments/poly8/keyboard.js";
import { init as poly8Midi } from "./instruments/poly8/midi.js";
import { init as midiSlMk3 } from "./midi/sl-mk3.js";
import { init as bassEngine } from "./instruments/bass/engine.js";
import { init as bassPanel } from "./instruments/bass/panel.js";
import { init as storageBackup } from "./storage/backup.js";
import { init as audioRecorder } from "./audio/recorder.js";
import { init as uiPowerOn } from "./ui/power-on.js";
import { init as uiWideView } from "./ui/wide-view.js";
import { init as bassDemoRiffs } from "./instruments/bass/demo-riffs.js";
import { init as synthBanks } from "./instruments/synth/banks.js";
import { init as poly8Views } from "./instruments/poly8/views.js";
import { init as midiKeyboards } from "./midi/keyboards.js";
import { init as uiLanguage, staticTexts } from "./ui/language.js";
import { init as midiLearnPerInstrument } from "./midi/learn-per-instrument.js";
import { init as liveLivePage } from "./live/live-page.js";
import { init as midiFreeMapping } from "./midi/free-mapping.js";
import { init as uiProgramMenu } from "./ui/program-menu.js";
import { init as midiLearnSwitches } from "./midi/learn-switches.js";
import { init as midiMidiLog } from "./midi/midi-log.js";
import { init as uiMidiBar } from "./ui/midi-bar.js";
import { init as uiWideBanks } from "./ui/wide-banks.js";
import { init as liveShortcutLive } from "./live/shortcut-live.js";
import { init as uiWindows } from "./ui/windows.js";
import { init as storageBackupChoice } from "./storage/backup-choice.js";
import { init as storageProgramDrag } from "./storage/program-drag.js";
import { init as uiBankManager } from "./ui/bank-manager.js";
import { init as uiTransferWizard } from "./ui/transfer-wizard.js";
import { init as effectsFxWindow } from "./effects/fx-window.js";
import { exposeConsole } from "./console.js";

staticTexts(); // the texts of index.html in the chosen language, before the panels are built
synthState();
audioEngine();
synthPanel();
synthTransport();
synthSteps();
synthWheels();
synthKeyboard();
uiDock();
synthAutosave();
drumpadPrograms();
drumpadPads();
drumpadEdit();
drumpadProgramList();
uiScreens();
drumpadEffects();
drumpadScenes();
midiMap();
midiInput();
midiReset();
poly8Engine();
poly8Panel();
poly8Programs();
poly8Keyboard();
poly8Midi();
midiSlMk3();
bassEngine();
bassPanel();
storageBackup();
audioRecorder();
uiPowerOn();
uiWideView();
bassDemoRiffs();
synthBanks();
poly8Views();
midiKeyboards();
uiLanguage();
midiLearnPerInstrument();
liveLivePage();
midiFreeMapping();
uiProgramMenu();
midiLearnSwitches();
midiMidiLog();
uiMidiBar();
uiWideBanks();
liveShortcutLive();
uiWindows();
storageBackupChoice();
storageProgramDrag();
uiBankManager();
uiTransferWizard();
effectsFxWindow();
exposeConsole();
