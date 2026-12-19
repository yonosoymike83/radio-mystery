
window.MYSTERY_CONFIG = {
  title: "Mystery Radio Cache",

  transmissions: [

    // =====================================
    // TRANSMISSION 1
    // =====================================

    {
      id: "01",
      title: "TRANSMISSION 1",
      enabled: true,

      minFrequency: 88.0,
      maxFrequency: 108.0,
      startFrequency: 94.0,

      tolerance: 0.035,
      signalRange: 0.85,

      stations: [

        {
          id: "north",
          title: "NORTH",
          frequency: 92.4,
          audio: "assets/north.mp3",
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
    },

    // =====================================
    // TRANSMISSION 2
    // =====================================

    {
      id: "02",
      title: "TRANSMISSION 2",
      enabled: false,
      stations: []
    },

    // =====================================
    // TRANSMISSION 3
    // =====================================

    {
      id: "03",
      title: "TRANSMISSION 3",
      enabled: false,
      stations: []
    }

  ]
};
