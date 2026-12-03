// Room IDs are stable links and analytics keys. Campus profiles below model equipment without claiming a room number.
const originalDemoRooms = [
  { id: "cedar-204", building: "Cedar Hall", number: "204", name: "Seminar room",
    display: "Ceiling projector", input: "HDMI 1", audio: "Ceiling speakers", microphone: "Handheld microphone" },
  { id: "cedar-218", building: "Cedar Hall", number: "218", name: "Lecture room",
    display: "Ceiling projector", input: "Laptop HDMI", audio: "Ceiling speakers", microphone: "Lapel microphone" },
  { id: "pine-102", building: "Pine Hall", number: "102", name: "Teaching lab",
    display: "Wall display", input: "HDMI 2", audio: "Display speakers", microphone: "Handheld microphone" },
  { id: "pine-116", building: "Pine Hall", number: "116", name: "Studio classroom",
    display: "Wall display", input: "Laptop HDMI", audio: "Wall speakers", microphone: "Lapel microphone" },
];

const classroom = {
  display: "1 projector and screen",
  input: "Laptop HDMI",
  audio: "Room speakers",
  microphone: "Room microphone",
  camera: "Classroom camera",
  computer: "Instructor computer",
  panel: "AV touchscreen",
};

const campusClassroom = (id, building, name, overrides = {}) =>
  ({ ...classroom, id, building, name, number: null, sample: true, ...overrides });
const serviceArea = (id, building, name, computer, printer, aliases = "") =>
  ({ id, building, name, number: null, sample: true, computer, printer, aliases });

export const rooms = [
  campusClassroom("stem-classroom", "STEM Building", "Example classroom", { aliases: "science technology engineering math" }),
  campusClassroom("stem-multi-display", "STEM Building", "Example multi-display classroom",
    { display: "Example layout: 3 projector screens and a TV" }),
  campusClassroom("library-classroom", "Library", "Example instruction classroom"),
  serviceArea("library-printing", "Library", "Example computer and printing area", "Public workstations", "Public printer"),
  campusClassroom("chemistry-teaching-lab", "Chemistry Labs", "Example teaching lab",
    { computer: "Instructor computer and lab workstations", aliases: "chem lab" }),
  campusClassroom("miller-classroom", "Science Miller", "Example classroom", { aliases: "miller science" }),
  campusClassroom("ferguson-classroom", "Ferguson", "Example classroom"),
  campusClassroom("business-classroom", "Business Building", "Example multi-display classroom",
    { display: "Example layout: 4 projector screens and a TV" }),
  serviceArea("physical-plant-office", "Physical Plant", "Example office", "Office workstation", "Office printer"),
  campusClassroom("austin-classroom", "Austin Building", "Example classroom", { aliases: "austin" }),
  serviceArea("austin-office", "Austin Building", "Example office", "Office workstation", "Office printer"),
  // Retain the original demo IDs so saved outcomes and direct links continue to work.
  ...originalDemoRooms.map(room => ({ ...classroom, ...room })),
];

// Shared with the server so the dashboard only accepts an issue offered for that location.
export const offersGuide = (room, guide) => Boolean(room?.[guide.equipment]);

export function roomEquipment(room) {
  return [
    ["Display", room.display], ["Laptop input", room.input], ["Speakers", room.audio],
    ["Microphone", room.microphone], ["Camera", room.camera], ["Computer", room.computer],
    ["AV controls", room.panel], ["Printer", room.printer],
  ].filter(([, value]) => value);
}

export const guides = [
  {
    id: "display", name: "No display", icon: "display", color: "purple", equipment: "display",
    description: "The projector is blank or says No Signal.",
    steps: [
      { id: "source", title: "Select the screen and source",
        details: room => "On the room control panel, select the projector or TV you want, then choose the room computer or the laptop input (“" + room.input + "” or its equivalent). Give the screen a moment to switch.",
        hint: "Look for the input label on the control panel or the display menu." },
      { id: "cable", title: "Check the laptop connection",
        details: () => "For a laptop, check its HDMI connector and adapter and wake the laptop. For the room PC, confirm that the instructor monitor has an image.",
        hint: "Use the cable labeled for the instructor laptop." },
      { id: "mirror", title: "Check the computer’s external display",
        details: () => "If using a laptop, check that it detects an external screen. On Windows, press Windows + P and choose Duplicate. On macOS, open System Settings → Displays and check that the room display appears.",
        hint: "Choose the room display before starting your presentation." },
    ],
  },
  {
    id: "audio", name: "No audio", icon: "audio", color: "mint", equipment: "audio",
    description: "Sound is missing or coming from the laptop.",
    steps: [
      { id: "mute", title: "Check volume and mute in two places",
        details: room => "Unmute the playback app and your laptop. Check the room control panel volume for the " + room.audio.toLowerCase() + ".",
        hint: "Start at a low volume and increase it gradually." },
      { id: "output", title: "Select the room’s sound output",
        details: room => "In your laptop’s sound settings, select the HDMI or room audio device. Then confirm that the control panel is on “" + room.input + ".”",
        hint: "An HDMI output can appear under the display manufacturer’s name." },
      { id: "test", title: "Try a second audio source",
        details: () => "Play a short, known audio clip. If the clip works, check the original app’s output and mute controls.",
        hint: "If you are in a meeting, look for the speaker selection inside the meeting app." },
    ],
  },
  {
    id: "microphone", name: "Microphone issue", icon: "mic", color: "peach", equipment: "microphone",
    description: "A classroom microphone is muted or inaudible.",
    steps: [
      { id: "power", title: "Check the microphone’s power and mute",
        details: room => "Turn on the " + room.microphone.toLowerCase() + " and check the microphone’s mute indicator. If the battery indicator is low, mention that in your report.",
        hint: "Use the microphone assigned to this room." },
      { id: "level", title: "Check the room microphone level",
        details: () => "Open the microphone controls on the room panel. Make sure the correct microphone channel is active and raise its level slightly.",
        hint: "Keep the microphone pointed away from the speakers to reduce feedback." },
      { id: "meeting", title: "Check where the mic is needed",
        details: () => "Test the microphone through the room speakers. If it works in the room but remote participants cannot hear you, check the meeting app’s microphone selection.",
        hint: "Report whether the issue affects the room, the meeting, or both." },
    ],
  },
  {
    id: "camera", name: "Camera issue", icon: "camera", color: "purple", equipment: "camera",
    description: "Classroom video is blank or uses the wrong camera.",
    steps: [
      { id: "source", title: "Select the classroom camera",
        details: room => "In the meeting or recording app, open video settings and choose the " +
          room.camera.toLowerCase() + ". Turn on video and check the preview.",
        hint: "The device may be listed by brand or USB device name." },
      { id: "privacy", title: "Check the camera controls",
        details: () => "Check for a privacy shutter or video mute icon. If the app reports a permission error, check the computer’s camera privacy settings.",
        hint: "Use a preview before sending video to a live meeting." },
      { id: "preview", title: "Check whether another app is using the camera",
        details: () => "Close camera previews or recording apps you opened, then reopen the video settings and try the preview again.",
        hint: "Report the camera name and any error message if it still fails." },
    ],
  },
  {
    id: "routing", name: "Touchscreen or display routing", icon: "routing", color: "mint", equipment: "panel",
    description: "The wrong screens are on, or the AV touchscreen won’t switch sources.",
    steps: [
      { id: "panel", title: "Wake the AV touchscreen",
        details: room => "Tap the " + room.panel.toLowerCase() +
          " once and look for the room’s AV controls. If it stays blank or unresponsive, prepare a report.",
        hint: "A display may take a moment to switch after you choose a source." },
      { id: "input", title: "Choose the computer or laptop as the source",
        details: room => "Choose the room computer or PC for the instructor computer. For a laptop, use the input labeled “" +
          room.input + "” or its equivalent on the panel.",
        hint: "The source is the device sending the picture." },
      { id: "screens", title: "Choose which screens should show the source",
        details: () => "If the panel has screen or destination controls, select the projector screens or TV you want. For the instructor monitor only, choose a local-only option if available, or turn off the room display destinations using the panel.",
        hint: "Panel labels vary. In the report, identify which screens work and which do not." },
    ],
  },
  {
    id: "computer", name: "Computer not working", icon: "computer", color: "purple", equipment: "computer",
    assetTag: true,
    description: "The computer won’t start, sign in, or respond.",
    steps: [
      { id: "power", title: "Check the computer and monitor status",
        details: () => "Wake the computer with the keyboard or mouse. Check that the monitor is on and look for indicator lights on the computer.",
        hint: "For an instructor PC with a working monitor but blank projectors, try the display routing guide." },
      { id: "symptom", title: "Identify where the problem starts",
        details: () => "If you can see the screen, check whether the issue starts at sign-in, in a particular app, or across the entire computer. Note any error message.",
        hint: "Keep passwords and other sign-in details out of the report." },
      { id: "retry", title: "Retry the affected app or restart through the menu",
        details: () => "Save your work if you can. Reopen the affected app. If the whole computer is slow and the menu responds, try a normal restart.",
        hint: "If the computer has a numbered asset sticker, add that tag to the report." },
    ],
  },
  {
    id: "printer", name: "Printer not working", icon: "printer", color: "peach", equipment: "printer",
    assetTag: true,
    description: "Jobs don’t print, or the printer displays an error.",
    steps: [
      { id: "status", title: "Check the printer display",
        details: room => "Check whether the " + room.printer.toLowerCase() +
          " is on. Look for an offline, paper, or toner message and note the exact wording.",
        hint: "If there is a jam, use posted instructions or report it to IT." },
      { id: "queue", title: "Confirm the selected printer and your job",
        details: () => "Check the printer name in the print dialog and look at the status of your own job in the queue.",
        hint: "Leave jobs submitted by other people in the queue." },
      { id: "retry", title: "Retry your job once",
        details: () => "If your first job shows an error, cancel your own job if you can and retry once after correcting the destination or paper setting.",
        hint: "Add the printer’s asset tag or queue name to the report if available." },
    ],
  },
];
