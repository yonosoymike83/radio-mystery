
// =====================================
// MYSTERY RADIO CACHE
// Configuración de emisoras
// =====================================

window.MYSTERY_CONFIG = {
  title: "Mystery Radio Cache",

  minFrequency: 88.0,
  maxFrequency: 108.0,
  startFrequency: 94.0,

  transmissions: [
    {
      id: "north",
      title: "NORTH",
      frequency: 92.4,
      audio: "assets/north.mp2",
      type: "coordinate"
    },
    {
      id: "music",
      title: "MUSIC",
      frequency: 98.6,
      audio: "assets/music.mp3",
      type: "decoy"
    },
    {
      id: "south",
      title: "SOUTH",
      frequency: 104.2,
      audio: "assets/south.mp3",
      type: "coordinate"
    }
  ]
};
