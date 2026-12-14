// Moonskai World Construction Atlas WA-01, region R01. Local metres, +z south.
const portPlan={
 "id": "R01",
 "name": "Waterfront industrial park",
 "bounds": [
  0,
  0,
  640,
  480
 ],
 "grid_m": 40,
 "description": "Factory-adjacent logistics district. Main gate to south, bay to east, rural route west and highway north.",
 "roads": [
  {
   "id": "I01",
   "name": "Gate Road",
   "centerline": [
    [
     120,
     480
    ],
    [
     120,
     0
    ]
   ],
   "width_m": 18,
   "kind": "road",
   "elevation_m": 0
  },
  {
   "id": "I02",
   "name": "Quay Avenue",
   "centerline": [
    [
     360,
     480
    ],
    [
     360,
     0
    ]
   ],
   "width_m": 18,
   "kind": "road",
   "elevation_m": 0
  },
  {
   "id": "I03",
   "name": "North Service",
   "centerline": [
    [
     0,
     80
    ],
    [
     440,
     80
    ]
   ],
   "width_m": 16,
   "kind": "road",
   "elevation_m": 0
  },
  {
   "id": "I04",
   "name": "Cargo Boulevard",
   "centerline": [
    [
     0,
     240
    ],
    [
     480,
     240
    ]
   ],
   "width_m": 20,
   "kind": "road",
   "elevation_m": 0
  },
  {
   "id": "I05",
   "name": "South Service",
   "centerline": [
    [
     40,
     400
    ],
    [
     440,
     400
    ]
   ],
   "width_m": 16,
   "kind": "road",
   "elevation_m": 0
  },
  {
   "id": "I06",
   "name": "Quay lane",
   "centerline": [
    [
     440,
     80
    ],
    [
     440,
     400
    ]
   ],
   "width_m": 12,
   "kind": "road",
   "elevation_m": 0
  }
 ],
 "areas": [
  {
   "id": "W01",
   "name": "Bay water",
   "bounds": [
    480,
    0,
    640,
    480
   ],
   "kind": "water",
   "detail": ""
  },
  {
   "id": "A01",
   "name": "Quay apron",
   "bounds": [
    450,
    0,
    480,
    480
   ],
   "kind": "service",
   "detail": "Truck turning and dockside working space"
  },
  {
   "id": "A02",
   "name": "Container stacks",
   "bounds": [
    140,
    260,
    340,
    382
   ],
   "kind": "service",
   "detail": "Container rows, 8 m aisles, loading equipment"
  },
  {
   "id": "A03",
   "name": "Trailer parking",
   "bounds": [
    18,
    260,
    100,
    382
   ],
   "kind": "service",
   "detail": "Truck slots 4 x 18 m; leave 12 m maneuver lane"
  },
  {
   "id": "P01",
   "name": "Pier A",
   "bounds": [
    480,
    64,
    552,
    96
   ],
   "kind": "service",
   "detail": ""
  },
  {
   "id": "P02",
   "name": "Passenger jetty",
   "bounds": [
    480,
    226,
    540,
    254
   ],
   "kind": "service",
   "detail": ""
  },
  {
   "id": "P03",
   "name": "Pier C",
   "bounds": [
    480,
    384,
    560,
    416
   ],
   "kind": "service",
   "detail": ""
  }
 ],
 "buildings": [
  {
   "id": "I-B01",
   "name": "Gate/security",
   "bounds": [
    28,
    414,
    86,
    458
   ],
   "entrance": [
    86,
    436.0
   ],
   "entrance_side": "E",
   "kind": "office",
   "room_program": [
    "Guard station",
    "Badge office",
    "Evidence store",
    "Staff break"
   ],
   "mission": "Check vehicle records; access credentials",
   "assets": "security desk, lockers, CCTV, access panel",
   "levels": 1,
   "enterable": true,
   "interiors": [
    {
     "level": 0,
     "elevation_m": 0.0,
     "corridor": [
      28,
      434.4,
      86,
      437.6
     ],
     "rooms": [
      {
       "id": "I-B01-L0-R1",
       "name": "Guard station",
       "bounds": [
        57.0,
        414,
        86,
        434.4
       ],
       "door": [
        71.5,
        434.4
       ],
       "door_segment": [
        [
         72.4,
         434.4
        ],
        [
         70.6,
         434.4
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "work table",
         "bounds": [
          83.4,
          415.4,
          84.6,
          419.0
         ],
         "height_m": 1.1
        },
        {
         "name": "cabinet",
         "bounds": [
          83.4,
          429.4,
          84.6,
          433.0
         ],
         "height_m": 1.1
        },
        {
         "name": "equipment shelf",
         "bounds": [
          58.4,
          415.4,
          59.6,
          419.0
         ],
         "height_m": 1.1
        },
        {
         "name": "work table",
         "bounds": [
          58.4,
          429.4,
          59.6,
          433.0
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        71.5,
        424.2
       ]
      },
      {
       "id": "I-B01-L0-R2",
       "name": "Badge office",
       "bounds": [
        57.0,
        437.6,
        86,
        458
       ],
       "door": [
        71.5,
        437.6
       ],
       "door_segment": [
        [
         72.4,
         437.6
        ],
        [
         70.6,
         437.6
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          83.4,
          439.0,
          84.6,
          442.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          83.4,
          453.0,
          84.6,
          456.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          58.4,
          439.0,
          59.6,
          442.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          58.4,
          453.0,
          59.6,
          456.6
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        71.5,
        447.8
       ]
      },
      {
       "id": "I-B01-L0-R3",
       "name": "Evidence store",
       "bounds": [
        28,
        414,
        57.0,
        434.4
       ],
       "door": [
        42.5,
        434.4
       ],
       "door_segment": [
        [
         43.4,
         434.4
        ],
        [
         41.6,
         434.4
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          54.4,
          415.4,
          55.6,
          419.0
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          54.4,
          429.4,
          55.6,
          433.0
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          29.4,
          415.4,
          30.6,
          419.0
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          29.4,
          429.4,
          30.6,
          433.0
         ],
         "height_m": 2.2
        }
       ],
       "interaction_anchor": [
        42.5,
        424.2
       ]
      },
      {
       "id": "I-B01-L0-R4",
       "name": "Staff break",
       "bounds": [
        28,
        437.6,
        57.0,
        458
       ],
       "door": [
        42.5,
        437.6
       ],
       "door_segment": [
        [
         43.4,
         437.6
        ],
        [
         41.6,
         437.6
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "bed or sofa",
         "bounds": [
          54.4,
          439.0,
          55.6,
          442.6
         ],
         "height_m": 1.1
        },
        {
         "name": "table and chairs",
         "bounds": [
          54.4,
          453.0,
          55.6,
          456.6
         ],
         "height_m": 1.1
        },
        {
         "name": "cabinet",
         "bounds": [
          29.4,
          439.0,
          30.6,
          442.6
         ],
         "height_m": 1.1
        },
        {
         "name": "bed or sofa",
         "bounds": [
          29.4,
          453.0,
          30.6,
          456.6
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        42.5,
        447.8
       ]
      }
     ],
     "circulation_cores": [],
     "exterior_door": {
      "point": [
       86,
       436.0
      ],
      "width_m": 2.4,
      "segment": [
       [
        86,
        434.8
       ],
       [
        86,
        437.2
       ]
      ]
     }
    }
   ],
   "height_m": 4.0,
   "discovery_anchors": [
    {
     "id": "I-B01-L0-R1-SEARCH",
     "point": [
      71.5,
      424.2
     ],
     "floor": 0,
     "room": "I-B01-L0-R1",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B01-L0-R2-SEARCH",
     "point": [
      71.5,
      447.8
     ],
     "floor": 0,
     "room": "I-B01-L0-R2",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B01-L0-R3-SEARCH",
     "point": [
      42.5,
      424.2
     ],
     "floor": 0,
     "room": "I-B01-L0-R3",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B01-L0-R4-SEARCH",
     "point": [
      42.5,
      447.8
     ],
     "floor": 0,
     "room": "I-B01-L0-R4",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    }
   ],
   "npc_anchors": [
    {
     "id": "I-B01-NPC1",
     "floor": 0,
     "point": [
      71.5,
      424.2
     ],
     "purpose": "primary dialogue/mission NPC"
    },
    {
     "id": "I-B01-NPC2",
     "floor": 0,
     "point": [
      71.5,
      447.8
     ],
     "purpose": "optional civilian or worker"
    }
   ],
   "approach": {
    "centerline": [
     [
      86,
      436.0
     ],
     [
      120.0,
      436.0
     ]
    ],
    "width_m": 3,
    "kind": "pedestrian or service apron; yield at road; do not block lanes"
   }
  },
  {
   "id": "I-B02",
   "name": "Warehouse A",
   "bounds": [
    144,
    102,
    334,
    220
   ],
   "entrance": [
    239.0,
    220
   ],
   "entrance_side": "S",
   "kind": "warehouse",
   "room_program": [
    "Receiving",
    "Pallet racks",
    "Secure cage",
    "Dispatch"
   ],
   "mission": "Locate missing shipment; recover repair parts",
   "assets": "pallets, racks, crates, forklifts, roll-up doors",
   "levels": 1,
   "enterable": true,
   "interiors": [
    {
     "level": 0,
     "elevation_m": 0.0,
     "corridor": [
      235.0,
      102,
      243.0,
      220
     ],
     "rooms": [
      {
       "id": "I-B02-L0-R1",
       "name": "Receiving",
       "bounds": [
        243.0,
        161.0,
        334,
        220
       ],
       "door": [
        243.0,
        190.5
       ],
       "door_segment": [
        [
         243.0,
         192.5
        ],
        [
         243.0,
         188.5
        ]
       ],
       "door_width": 4,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          329.0,
          217.4,
          332.6,
          218.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          244.4,
          217.4,
          248.0,
          218.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          329.0,
          162.4,
          332.6,
          163.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          244.4,
          162.4,
          248.0,
          163.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          311.67,
          204.7,
          314.47,
          205.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          311.67,
          175.2,
          314.47,
          176.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          266.17,
          204.7,
          268.97,
          205.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          266.17,
          175.2,
          268.97,
          176.3
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        288.5,
        190.5
       ]
      },
      {
       "id": "I-B02-L0-R2",
       "name": "Pallet racks",
       "bounds": [
        144,
        161.0,
        235.0,
        220
       ],
       "door": [
        235.0,
        190.5
       ],
       "door_segment": [
        [
         235.0,
         192.5
        ],
        [
         235.0,
         188.5
        ]
       ],
       "door_width": 4,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          230.0,
          217.4,
          233.6,
          218.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          145.4,
          217.4,
          149.0,
          218.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          230.0,
          162.4,
          233.6,
          163.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          145.4,
          162.4,
          149.0,
          163.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          212.67,
          204.7,
          215.47,
          205.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          212.67,
          175.2,
          215.47,
          176.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          167.17,
          204.7,
          169.97,
          205.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          167.17,
          175.2,
          169.97,
          176.3
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        189.5,
        190.5
       ]
      },
      {
       "id": "I-B02-L0-R3",
       "name": "Secure cage",
       "bounds": [
        243.0,
        102,
        334,
        161.0
       ],
       "door": [
        243.0,
        131.5
       ],
       "door_segment": [
        [
         243.0,
         133.5
        ],
        [
         243.0,
         129.5
        ]
       ],
       "door_width": 4,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          329.0,
          158.4,
          332.6,
          159.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          244.4,
          158.4,
          248.0,
          159.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          329.0,
          103.4,
          332.6,
          104.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          244.4,
          103.4,
          248.0,
          104.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          311.67,
          145.7,
          314.47,
          146.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          311.67,
          116.2,
          314.47,
          117.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          266.17,
          145.7,
          268.97,
          146.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          266.17,
          116.2,
          268.97,
          117.3
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        288.5,
        131.5
       ]
      },
      {
       "id": "I-B02-L0-R4",
       "name": "Dispatch",
       "bounds": [
        144,
        102,
        235.0,
        161.0
       ],
       "door": [
        235.0,
        131.5
       ],
       "door_segment": [
        [
         235.0,
         133.5
        ],
        [
         235.0,
         129.5
        ]
       ],
       "door_width": 4,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          230.0,
          158.4,
          233.6,
          159.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          145.4,
          158.4,
          149.0,
          159.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          230.0,
          103.4,
          233.6,
          104.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          145.4,
          103.4,
          149.0,
          104.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          212.67,
          145.7,
          215.47,
          146.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          212.67,
          116.2,
          215.47,
          117.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          167.17,
          145.7,
          169.97,
          146.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          167.17,
          116.2,
          169.97,
          117.3
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        189.5,
        131.5
       ]
      }
     ],
     "circulation_cores": [],
     "exterior_door": {
      "point": [
       239.0,
       220
      ],
      "width_m": 6,
      "segment": [
       [
        236.0,
        220
       ],
       [
        242.0,
        220
       ]
      ]
     }
    }
   ],
   "height_m": 9,
   "discovery_anchors": [
    {
     "id": "I-B02-L0-R1-SEARCH",
     "point": [
      288.5,
      190.5
     ],
     "floor": 0,
     "room": "I-B02-L0-R1",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B02-L0-R2-SEARCH",
     "point": [
      189.5,
      190.5
     ],
     "floor": 0,
     "room": "I-B02-L0-R2",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B02-L0-R3-SEARCH",
     "point": [
      288.5,
      131.5
     ],
     "floor": 0,
     "room": "I-B02-L0-R3",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B02-L0-R4-SEARCH",
     "point": [
      189.5,
      131.5
     ],
     "floor": 0,
     "room": "I-B02-L0-R4",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    }
   ],
   "npc_anchors": [
    {
     "id": "I-B02-NPC1",
     "floor": 0,
     "point": [
      288.5,
      190.5
     ],
     "purpose": "primary dialogue/mission NPC"
    },
    {
     "id": "I-B02-NPC2",
     "floor": 0,
     "point": [
      189.5,
      190.5
     ],
     "purpose": "optional civilian or worker"
    }
   ],
   "approach": {
    "centerline": [
     [
      239.0,
      220
     ],
     [
      239.0,
      240.0
     ]
    ],
    "width_m": 5,
    "kind": "pedestrian or service apron; yield at road; do not block lanes"
   }
  },
  {
   "id": "I-B03",
   "name": "Warehouse B",
   "bounds": [
    20,
    102,
    100,
    220
   ],
   "entrance": [
    60.0,
    220
   ],
   "entrance_side": "S",
   "kind": "warehouse",
   "room_program": [
    "Receiving",
    "Bulk storage",
    "Tools cage",
    "Dispatch"
   ],
   "mission": "Find cargo discrepancy and witnesses",
   "assets": "crates, shelving, straps, hand truck",
   "levels": 1,
   "enterable": true,
   "interiors": [
    {
     "level": 0,
     "elevation_m": 0.0,
     "corridor": [
      56.0,
      102,
      64.0,
      220
     ],
     "rooms": [
      {
       "id": "I-B03-L0-R1",
       "name": "Receiving",
       "bounds": [
        64.0,
        161.0,
        100,
        220
       ],
       "door": [
        64.0,
        190.5
       ],
       "door_segment": [
        [
         64.0,
         192.5
        ],
        [
         64.0,
         188.5
        ]
       ],
       "door_width": 4,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          95.0,
          217.4,
          98.6,
          218.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          65.4,
          217.4,
          69.0,
          218.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          95.0,
          162.4,
          98.6,
          163.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          65.4,
          162.4,
          69.0,
          163.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          90.32,
          204.7,
          93.12,
          205.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          90.32,
          175.2,
          93.12,
          176.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          72.32,
          204.7,
          75.12,
          205.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          72.32,
          175.2,
          75.12,
          176.3
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        82.0,
        190.5
       ]
      },
      {
       "id": "I-B03-L0-R2",
       "name": "Bulk storage",
       "bounds": [
        20,
        161.0,
        56.0,
        220
       ],
       "door": [
        56.0,
        190.5
       ],
       "door_segment": [
        [
         56.0,
         192.5
        ],
        [
         56.0,
         188.5
        ]
       ],
       "door_width": 4,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          51.0,
          217.4,
          54.6,
          218.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          21.4,
          217.4,
          25.0,
          218.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          51.0,
          162.4,
          54.6,
          163.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          21.4,
          162.4,
          25.0,
          163.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          46.32,
          204.7,
          49.12,
          205.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          46.32,
          175.2,
          49.12,
          176.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          28.32,
          204.7,
          31.12,
          205.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          28.32,
          175.2,
          31.12,
          176.3
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        38.0,
        190.5
       ]
      },
      {
       "id": "I-B03-L0-R3",
       "name": "Tools cage",
       "bounds": [
        64.0,
        102,
        100,
        161.0
       ],
       "door": [
        64.0,
        131.5
       ],
       "door_segment": [
        [
         64.0,
         133.5
        ],
        [
         64.0,
         129.5
        ]
       ],
       "door_width": 4,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          95.0,
          158.4,
          98.6,
          159.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          65.4,
          158.4,
          69.0,
          159.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          95.0,
          103.4,
          98.6,
          104.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          65.4,
          103.4,
          69.0,
          104.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          90.32,
          145.7,
          93.12,
          146.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          90.32,
          116.2,
          93.12,
          117.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          72.32,
          145.7,
          75.12,
          146.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          72.32,
          116.2,
          75.12,
          117.3
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        82.0,
        131.5
       ]
      },
      {
       "id": "I-B03-L0-R4",
       "name": "Dispatch",
       "bounds": [
        20,
        102,
        56.0,
        161.0
       ],
       "door": [
        56.0,
        131.5
       ],
       "door_segment": [
        [
         56.0,
         133.5
        ],
        [
         56.0,
         129.5
        ]
       ],
       "door_width": 4,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          51.0,
          158.4,
          54.6,
          159.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          21.4,
          158.4,
          25.0,
          159.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          51.0,
          103.4,
          54.6,
          104.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          21.4,
          103.4,
          25.0,
          104.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          46.32,
          145.7,
          49.12,
          146.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          46.32,
          116.2,
          49.12,
          117.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          28.32,
          145.7,
          31.12,
          146.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          28.32,
          116.2,
          31.12,
          117.3
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        38.0,
        131.5
       ]
      }
     ],
     "circulation_cores": [],
     "exterior_door": {
      "point": [
       60.0,
       220
      ],
      "width_m": 6,
      "segment": [
       [
        57.0,
        220
       ],
       [
        63.0,
        220
       ]
      ]
     }
    }
   ],
   "height_m": 9,
   "discovery_anchors": [
    {
     "id": "I-B03-L0-R1-SEARCH",
     "point": [
      82.0,
      190.5
     ],
     "floor": 0,
     "room": "I-B03-L0-R1",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B03-L0-R2-SEARCH",
     "point": [
      38.0,
      190.5
     ],
     "floor": 0,
     "room": "I-B03-L0-R2",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B03-L0-R3-SEARCH",
     "point": [
      82.0,
      131.5
     ],
     "floor": 0,
     "room": "I-B03-L0-R3",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B03-L0-R4-SEARCH",
     "point": [
      38.0,
      131.5
     ],
     "floor": 0,
     "room": "I-B03-L0-R4",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    }
   ],
   "npc_anchors": [
    {
     "id": "I-B03-NPC1",
     "floor": 0,
     "point": [
      82.0,
      190.5
     ],
     "purpose": "primary dialogue/mission NPC"
    },
    {
     "id": "I-B03-NPC2",
     "floor": 0,
     "point": [
      38.0,
      190.5
     ],
     "purpose": "optional civilian or worker"
    }
   ],
   "approach": {
    "centerline": [
     [
      60.0,
      220
     ],
     [
      60.0,
      240.0
     ]
    ],
    "width_m": 5,
    "kind": "pedestrian or service apron; yield at road; do not block lanes"
   }
  },
  {
   "id": "I-B04",
   "name": "Repair garage",
   "bounds": [
    144,
    18,
    242,
    62
   ],
   "entrance": [
    193.0,
    62
   ],
   "entrance_side": "S",
   "kind": "workshop",
   "room_program": [
    "Service bay",
    "Parts store",
    "Tools",
    "Office"
   ],
   "mission": "Repair a vehicle; meet dock mechanic",
   "assets": "vehicle lift, workbench, compressor, tires",
   "levels": 1,
   "enterable": true,
   "interiors": [
    {
     "level": 0,
     "elevation_m": 0.0,
     "corridor": [
      191.0,
      18,
      195.0,
      62
     ],
     "rooms": [
      {
       "id": "I-B04-L0-R1",
       "name": "Service bay",
       "bounds": [
        195.0,
        40.0,
        242,
        62
       ],
       "door": [
        195.0,
        51.0
       ],
       "door_segment": [
        [
         195.0,
         51.9
        ],
        [
         195.0,
         50.1
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "parking bay",
         "bounds": [
          237.0,
          59.4,
          240.6,
          60.6
         ],
         "height_m": 1.1
        },
        {
         "name": "parking bay",
         "bounds": [
          196.4,
          59.4,
          200.0,
          60.6
         ],
         "height_m": 1.1
        },
        {
         "name": "equipment cabinet",
         "bounds": [
          237.0,
          41.4,
          240.6,
          42.6
         ],
         "height_m": 1.1
        },
        {
         "name": "parking bay",
         "bounds": [
          196.4,
          41.4,
          200.0,
          42.6
         ],
         "height_m": 1.1
        },
        {
         "name": "parking bay",
         "bounds": [
          229.79,
          55.95,
          232.59,
          57.05
         ],
         "height_m": 1.1
        },
        {
         "name": "parking bay",
         "bounds": [
          229.79,
          44.95,
          232.59,
          46.05
         ],
         "height_m": 1.1
        },
        {
         "name": "parking bay",
         "bounds": [
          206.29,
          55.95,
          209.09,
          57.05
         ],
         "height_m": 1.1
        },
        {
         "name": "parking bay",
         "bounds": [
          206.29,
          44.95,
          209.09,
          46.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        218.5,
        51.0
       ]
      },
      {
       "id": "I-B04-L0-R2",
       "name": "Parts store",
       "bounds": [
        144,
        40.0,
        191.0,
        62
       ],
       "door": [
        191.0,
        51.0
       ],
       "door_segment": [
        [
         191.0,
         51.9
        ],
        [
         191.0,
         50.1
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          186.0,
          59.4,
          189.6,
          60.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          145.4,
          59.4,
          149.0,
          60.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          186.0,
          41.4,
          189.6,
          42.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          145.4,
          41.4,
          149.0,
          42.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          178.79,
          55.95,
          181.59,
          57.05
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          178.79,
          44.95,
          181.59,
          46.05
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          155.29,
          55.95,
          158.09,
          57.05
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          155.29,
          44.95,
          158.09,
          46.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        167.5,
        51.0
       ]
      },
      {
       "id": "I-B04-L0-R3",
       "name": "Tools",
       "bounds": [
        195.0,
        18,
        242,
        40.0
       ],
       "door": [
        195.0,
        29.0
       ],
       "door_segment": [
        [
         195.0,
         29.9
        ],
        [
         195.0,
         28.1
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "workbench",
         "bounds": [
          237.0,
          37.4,
          240.6,
          38.6
         ],
         "height_m": 1.1
        },
        {
         "name": "tool chest",
         "bounds": [
          196.4,
          37.4,
          200.0,
          38.6
         ],
         "height_m": 1.1
        },
        {
         "name": "parts rack",
         "bounds": [
          237.0,
          19.4,
          240.6,
          20.6
         ],
         "height_m": 2.2
        },
        {
         "name": "workbench",
         "bounds": [
          196.4,
          19.4,
          200.0,
          20.6
         ],
         "height_m": 1.1
        },
        {
         "name": "tool chest",
         "bounds": [
          229.79,
          33.95,
          232.59,
          35.05
         ],
         "height_m": 1.1
        },
        {
         "name": "tool chest",
         "bounds": [
          229.79,
          22.95,
          232.59,
          24.05
         ],
         "height_m": 1.1
        },
        {
         "name": "tool chest",
         "bounds": [
          206.29,
          33.95,
          209.09,
          35.05
         ],
         "height_m": 1.1
        },
        {
         "name": "tool chest",
         "bounds": [
          206.29,
          22.95,
          209.09,
          24.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        218.5,
        29.0
       ]
      },
      {
       "id": "I-B04-L0-R4",
       "name": "Office",
       "bounds": [
        144,
        18,
        191.0,
        40.0
       ],
       "door": [
        191.0,
        29.0
       ],
       "door_segment": [
        [
         191.0,
         29.9
        ],
        [
         191.0,
         28.1
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          186.0,
          37.4,
          189.6,
          38.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          145.4,
          37.4,
          149.0,
          38.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          186.0,
          19.4,
          189.6,
          20.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          145.4,
          19.4,
          149.0,
          20.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          178.79,
          33.95,
          181.59,
          35.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          178.79,
          22.95,
          181.59,
          24.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          155.29,
          33.95,
          158.09,
          35.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          155.29,
          22.95,
          158.09,
          24.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        167.5,
        29.0
       ]
      }
     ],
     "circulation_cores": [],
     "exterior_door": {
      "point": [
       193.0,
       62
      ],
      "width_m": 2.4,
      "segment": [
       [
        191.8,
        62
       ],
       [
        194.2,
        62
       ]
      ]
     }
    }
   ],
   "height_m": 6,
   "discovery_anchors": [
    {
     "id": "I-B04-L0-R1-SEARCH",
     "point": [
      218.5,
      51.0
     ],
     "floor": 0,
     "room": "I-B04-L0-R1",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B04-L0-R2-SEARCH",
     "point": [
      167.5,
      51.0
     ],
     "floor": 0,
     "room": "I-B04-L0-R2",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B04-L0-R3-SEARCH",
     "point": [
      218.5,
      29.0
     ],
     "floor": 0,
     "room": "I-B04-L0-R3",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B04-L0-R4-SEARCH",
     "point": [
      167.5,
      29.0
     ],
     "floor": 0,
     "room": "I-B04-L0-R4",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    }
   ],
   "npc_anchors": [
    {
     "id": "I-B04-NPC1",
     "floor": 0,
     "point": [
      218.5,
      51.0
     ],
     "purpose": "primary dialogue/mission NPC"
    },
    {
     "id": "I-B04-NPC2",
     "floor": 0,
     "point": [
      167.5,
      51.0
     ],
     "purpose": "optional civilian or worker"
    }
   ],
   "approach": {
    "centerline": [
     [
      193.0,
      62
     ],
     [
      193.0,
      80.0
     ]
    ],
    "width_m": 5,
    "kind": "pedestrian or service apron; yield at road; do not block lanes"
   }
  },
  {
   "id": "I-B05",
   "name": "Port administration",
   "bounds": [
    258,
    18,
    336,
    62
   ],
   "entrance": [
    297.0,
    62
   ],
   "entrance_side": "S",
   "kind": "office",
   "room_program": [
    "Reception",
    "Manifest office",
    "Control room",
    "Staff room"
   ],
   "mission": "Cross-check manifests and talk to dispatcher",
   "assets": "desks, monitors, cabinets, radios",
   "levels": 1,
   "enterable": true,
   "interiors": [
    {
     "level": 0,
     "elevation_m": 0.0,
     "corridor": [
      295.4,
      18,
      298.6,
      62
     ],
     "rooms": [
      {
       "id": "I-B05-L0-R1",
       "name": "Reception",
       "bounds": [
        298.6,
        40.0,
        336,
        62
       ],
       "door": [
        298.6,
        51.0
       ],
       "door_segment": [
        [
         298.6,
         51.9
        ],
        [
         298.6,
         50.1
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          331.0,
          59.4,
          334.6,
          60.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          300.0,
          59.4,
          303.6,
          60.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          331.0,
          41.4,
          334.6,
          42.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          300.0,
          41.4,
          303.6,
          42.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          325.998,
          55.95,
          328.798,
          57.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          325.998,
          44.95,
          328.798,
          46.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          307.298,
          55.95,
          310.098,
          57.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          307.298,
          44.95,
          310.098,
          46.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        317.3,
        51.0
       ]
      },
      {
       "id": "I-B05-L0-R2",
       "name": "Manifest office",
       "bounds": [
        258,
        40.0,
        295.4,
        62
       ],
       "door": [
        295.4,
        51.0
       ],
       "door_segment": [
        [
         295.4,
         51.9
        ],
        [
         295.4,
         50.1
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          290.4,
          59.4,
          294.0,
          60.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          259.4,
          59.4,
          263.0,
          60.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          290.4,
          41.4,
          294.0,
          42.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          259.4,
          41.4,
          263.0,
          42.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          285.398,
          55.95,
          288.198,
          57.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          285.398,
          44.95,
          288.198,
          46.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          266.698,
          55.95,
          269.498,
          57.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          266.698,
          44.95,
          269.498,
          46.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        276.7,
        51.0
       ]
      },
      {
       "id": "I-B05-L0-R3",
       "name": "Control room",
       "bounds": [
        298.6,
        18,
        336,
        40.0
       ],
       "door": [
        298.6,
        29.0
       ],
       "door_segment": [
        [
         298.6,
         29.9
        ],
        [
         298.6,
         28.1
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          331.0,
          37.4,
          334.6,
          38.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          300.0,
          37.4,
          303.6,
          38.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          331.0,
          19.4,
          334.6,
          20.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          300.0,
          19.4,
          303.6,
          20.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          325.998,
          33.95,
          328.798,
          35.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          325.998,
          22.95,
          328.798,
          24.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          307.298,
          33.95,
          310.098,
          35.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          307.298,
          22.95,
          310.098,
          24.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        317.3,
        29.0
       ]
      },
      {
       "id": "I-B05-L0-R4",
       "name": "Staff room",
       "bounds": [
        258,
        18,
        295.4,
        40.0
       ],
       "door": [
        295.4,
        29.0
       ],
       "door_segment": [
        [
         295.4,
         29.9
        ],
        [
         295.4,
         28.1
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          290.4,
          37.4,
          294.0,
          38.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          259.4,
          37.4,
          263.0,
          38.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          290.4,
          19.4,
          294.0,
          20.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          259.4,
          19.4,
          263.0,
          20.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          285.398,
          33.95,
          288.198,
          35.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          285.398,
          22.95,
          288.198,
          24.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          266.698,
          33.95,
          269.498,
          35.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          266.698,
          22.95,
          269.498,
          24.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        276.7,
        29.0
       ]
      }
     ],
     "circulation_cores": [],
     "exterior_door": {
      "point": [
       297.0,
       62
      ],
      "width_m": 2.4,
      "segment": [
       [
        295.8,
        62
       ],
       [
        298.2,
        62
       ]
      ]
     }
    }
   ],
   "height_m": 4.0,
   "discovery_anchors": [
    {
     "id": "I-B05-L0-R1-SEARCH",
     "point": [
      317.3,
      51.0
     ],
     "floor": 0,
     "room": "I-B05-L0-R1",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B05-L0-R2-SEARCH",
     "point": [
      276.7,
      51.0
     ],
     "floor": 0,
     "room": "I-B05-L0-R2",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B05-L0-R3-SEARCH",
     "point": [
      317.3,
      29.0
     ],
     "floor": 0,
     "room": "I-B05-L0-R3",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B05-L0-R4-SEARCH",
     "point": [
      276.7,
      29.0
     ],
     "floor": 0,
     "room": "I-B05-L0-R4",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    }
   ],
   "npc_anchors": [
    {
     "id": "I-B05-NPC1",
     "floor": 0,
     "point": [
      317.3,
      51.0
     ],
     "purpose": "primary dialogue/mission NPC"
    },
    {
     "id": "I-B05-NPC2",
     "floor": 0,
     "point": [
      276.7,
      51.0
     ],
     "purpose": "optional civilian or worker"
    }
   ],
   "approach": {
    "centerline": [
     [
      297.0,
      62
     ],
     [
      297.0,
      80.0
     ]
    ],
    "width_m": 3,
    "kind": "pedestrian or service apron; yield at road; do not block lanes"
   }
  },
  {
   "id": "I-B06",
   "name": "Dock control",
   "bounds": [
    378,
    106,
    426,
    156
   ],
   "entrance": [
    402.0,
    156
   ],
   "entrance_side": "S",
   "kind": "office",
   "room_program": [
    "Dispatch",
    "Harbor control",
    "Stores",
    "Break room"
   ],
   "mission": "Open berth; locate vessel authorization",
   "assets": "console, radio, maps, lockers",
   "levels": 1,
   "enterable": true,
   "interiors": [
    {
     "level": 0,
     "elevation_m": 0.0,
     "corridor": [
      400.4,
      106,
      403.6,
      156
     ],
     "rooms": [
      {
       "id": "I-B06-L0-R1",
       "name": "Dispatch",
       "bounds": [
        403.6,
        131.0,
        426,
        156
       ],
       "door": [
        403.6,
        143.5
       ],
       "door_segment": [
        [
         403.6,
         144.4
        ],
        [
         403.6,
         142.6
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          421.0,
          153.4,
          424.6,
          154.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          405.0,
          153.4,
          408.6,
          154.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          421.0,
          132.4,
          424.6,
          133.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          405.0,
          132.4,
          408.6,
          133.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          419.448,
          149.2,
          422.248,
          150.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          419.448,
          136.7,
          422.248,
          137.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          408.248,
          149.2,
          411.048,
          150.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          408.248,
          136.7,
          411.048,
          137.8
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        414.8,
        143.5
       ]
      },
      {
       "id": "I-B06-L0-R2",
       "name": "Harbor control",
       "bounds": [
        378,
        131.0,
        400.4,
        156
       ],
       "door": [
        400.4,
        143.5
       ],
       "door_segment": [
        [
         400.4,
         144.4
        ],
        [
         400.4,
         142.6
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          395.4,
          153.4,
          399.0,
          154.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          379.4,
          153.4,
          383.0,
          154.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          395.4,
          132.4,
          399.0,
          133.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          379.4,
          132.4,
          383.0,
          133.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          393.848,
          149.2,
          396.648,
          150.3
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          393.848,
          136.7,
          396.648,
          137.8
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          382.648,
          149.2,
          385.448,
          150.3
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          382.648,
          136.7,
          385.448,
          137.8
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        389.2,
        143.5
       ]
      },
      {
       "id": "I-B06-L0-R3",
       "name": "Stores",
       "bounds": [
        403.6,
        106,
        426,
        131.0
       ],
       "door": [
        403.6,
        118.5
       ],
       "door_segment": [
        [
         403.6,
         119.4
        ],
        [
         403.6,
         117.6
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          421.0,
          128.4,
          424.6,
          129.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          405.0,
          128.4,
          408.6,
          129.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          421.0,
          107.4,
          424.6,
          108.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          405.0,
          107.4,
          408.6,
          108.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          419.448,
          124.2,
          422.248,
          125.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          419.448,
          111.7,
          422.248,
          112.8
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          408.248,
          124.2,
          411.048,
          125.3
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          408.248,
          111.7,
          411.048,
          112.8
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        414.8,
        118.5
       ]
      },
      {
       "id": "I-B06-L0-R4",
       "name": "Break room",
       "bounds": [
        378,
        106,
        400.4,
        131.0
       ],
       "door": [
        400.4,
        118.5
       ],
       "door_segment": [
        [
         400.4,
         119.4
        ],
        [
         400.4,
         117.6
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "bed or sofa",
         "bounds": [
          395.4,
          128.4,
          399.0,
          129.6
         ],
         "height_m": 1.1
        },
        {
         "name": "table and chairs",
         "bounds": [
          379.4,
          128.4,
          383.0,
          129.6
         ],
         "height_m": 1.1
        },
        {
         "name": "cabinet",
         "bounds": [
          395.4,
          107.4,
          399.0,
          108.6
         ],
         "height_m": 1.1
        },
        {
         "name": "bed or sofa",
         "bounds": [
          379.4,
          107.4,
          383.0,
          108.6
         ],
         "height_m": 1.1
        },
        {
         "name": "table and chairs",
         "bounds": [
          393.848,
          124.2,
          396.648,
          125.3
         ],
         "height_m": 1.1
        },
        {
         "name": "table and chairs",
         "bounds": [
          393.848,
          111.7,
          396.648,
          112.8
         ],
         "height_m": 1.1
        },
        {
         "name": "table and chairs",
         "bounds": [
          382.648,
          124.2,
          385.448,
          125.3
         ],
         "height_m": 1.1
        },
        {
         "name": "table and chairs",
         "bounds": [
          382.648,
          111.7,
          385.448,
          112.8
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        389.2,
        118.5
       ]
      }
     ],
     "circulation_cores": [],
     "exterior_door": {
      "point": [
       402.0,
       156
      ],
      "width_m": 2.4,
      "segment": [
       [
        400.8,
        156
       ],
       [
        403.2,
        156
       ]
      ]
     }
    }
   ],
   "height_m": 4.0,
   "discovery_anchors": [
    {
     "id": "I-B06-L0-R1-SEARCH",
     "point": [
      414.8,
      143.5
     ],
     "floor": 0,
     "room": "I-B06-L0-R1",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B06-L0-R2-SEARCH",
     "point": [
      389.2,
      143.5
     ],
     "floor": 0,
     "room": "I-B06-L0-R2",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B06-L0-R3-SEARCH",
     "point": [
      414.8,
      118.5
     ],
     "floor": 0,
     "room": "I-B06-L0-R3",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B06-L0-R4-SEARCH",
     "point": [
      389.2,
      118.5
     ],
     "floor": 0,
     "room": "I-B06-L0-R4",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    }
   ],
   "npc_anchors": [
    {
     "id": "I-B06-NPC1",
     "floor": 0,
     "point": [
      414.8,
      143.5
     ],
     "purpose": "primary dialogue/mission NPC"
    },
    {
     "id": "I-B06-NPC2",
     "floor": 0,
     "point": [
      389.2,
      143.5
     ],
     "purpose": "optional civilian or worker"
    }
   ],
   "approach": {
    "centerline": [
     [
      402.0,
      156
     ],
     [
      402.0,
      240.0
     ]
    ],
    "width_m": 3,
    "kind": "pedestrian or service apron; yield at road; do not block lanes"
   }
  },
  {
   "id": "I-B07",
   "name": "Marine supply",
   "bounds": [
    378,
    258,
    426,
    322
   ],
   "entrance": [
    402.0,
    258
   ],
   "entrance_side": "N",
   "kind": "shop",
   "room_program": [
    "Sales",
    "Equipment",
    "Stockroom",
    "Office"
   ],
   "mission": "Acquire fuel, repair supplies or passage",
   "assets": "counter, shelves, life jackets, fuel cans",
   "levels": 1,
   "enterable": true,
   "interiors": [
    {
     "level": 0,
     "elevation_m": 0.0,
     "corridor": [
      400.4,
      258,
      403.6,
      322
     ],
     "rooms": [
      {
       "id": "I-B07-L0-R1",
       "name": "Sales",
       "bounds": [
        378,
        258,
        400.4,
        290.0
       ],
       "door": [
        400.4,
        274.0
       ],
       "door_segment": [
        [
         400.4,
         273.1
        ],
        [
         400.4,
         274.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "service counter",
         "bounds": [
          379.4,
          259.4,
          383.0,
          260.6
         ],
         "height_m": 1.1
        },
        {
         "name": "display shelf",
         "bounds": [
          395.4,
          259.4,
          399.0,
          260.6
         ],
         "height_m": 1.1
        },
        {
         "name": "display shelf",
         "bounds": [
          379.4,
          287.4,
          383.0,
          288.6
         ],
         "height_m": 1.1
        },
        {
         "name": "service counter",
         "bounds": [
          395.4,
          287.4,
          399.0,
          288.6
         ],
         "height_m": 1.1
        },
        {
         "name": "display shelf",
         "bounds": [
          381.752,
          265.45,
          384.552,
          266.55
         ],
         "height_m": 1.1
        },
        {
         "name": "display shelf",
         "bounds": [
          381.752,
          281.45,
          384.552,
          282.55
         ],
         "height_m": 1.1
        },
        {
         "name": "display shelf",
         "bounds": [
          392.952,
          265.45,
          395.752,
          266.55
         ],
         "height_m": 1.1
        },
        {
         "name": "display shelf",
         "bounds": [
          392.952,
          281.45,
          395.752,
          282.55
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        389.2,
        274.0
       ]
      },
      {
       "id": "I-B07-L0-R2",
       "name": "Equipment",
       "bounds": [
        403.6,
        258,
        426,
        290.0
       ],
       "door": [
        403.6,
        274.0
       ],
       "door_segment": [
        [
         403.6,
         273.1
        ],
        [
         403.6,
         274.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          405.0,
          259.4,
          408.6,
          260.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          421.0,
          259.4,
          424.6,
          260.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          405.0,
          287.4,
          408.6,
          288.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          421.0,
          287.4,
          424.6,
          288.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          407.352,
          265.45,
          410.152,
          266.55
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          407.352,
          281.45,
          410.152,
          282.55
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          418.552,
          265.45,
          421.352,
          266.55
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          418.552,
          281.45,
          421.352,
          282.55
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        414.8,
        274.0
       ]
      },
      {
       "id": "I-B07-L0-R3",
       "name": "Stockroom",
       "bounds": [
        378,
        290.0,
        400.4,
        322
       ],
       "door": [
        400.4,
        306.0
       ],
       "door_segment": [
        [
         400.4,
         305.1
        ],
        [
         400.4,
         306.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          379.4,
          291.4,
          383.0,
          292.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          395.4,
          291.4,
          399.0,
          292.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          379.4,
          319.4,
          383.0,
          320.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          395.4,
          319.4,
          399.0,
          320.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          381.752,
          297.45,
          384.552,
          298.55
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          381.752,
          313.45,
          384.552,
          314.55
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          392.952,
          297.45,
          395.752,
          298.55
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          392.952,
          313.45,
          395.752,
          314.55
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        389.2,
        306.0
       ]
      },
      {
       "id": "I-B07-L0-R4",
       "name": "Office",
       "bounds": [
        403.6,
        290.0,
        426,
        322
       ],
       "door": [
        403.6,
        306.0
       ],
       "door_segment": [
        [
         403.6,
         305.1
        ],
        [
         403.6,
         306.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          405.0,
          291.4,
          408.6,
          292.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          421.0,
          291.4,
          424.6,
          292.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          405.0,
          319.4,
          408.6,
          320.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          421.0,
          319.4,
          424.6,
          320.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          407.352,
          297.45,
          410.152,
          298.55
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          407.352,
          313.45,
          410.152,
          314.55
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          418.552,
          297.45,
          421.352,
          298.55
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          418.552,
          313.45,
          421.352,
          314.55
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        414.8,
        306.0
       ]
      }
     ],
     "circulation_cores": [],
     "exterior_door": {
      "point": [
       402.0,
       258
      ],
      "width_m": 2.4,
      "segment": [
       [
        400.8,
        258
       ],
       [
        403.2,
        258
       ]
      ]
     }
    }
   ],
   "height_m": 4.0,
   "discovery_anchors": [
    {
     "id": "I-B07-L0-R1-SEARCH",
     "point": [
      389.2,
      274.0
     ],
     "floor": 0,
     "room": "I-B07-L0-R1",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B07-L0-R2-SEARCH",
     "point": [
      414.8,
      274.0
     ],
     "floor": 0,
     "room": "I-B07-L0-R2",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B07-L0-R3-SEARCH",
     "point": [
      389.2,
      306.0
     ],
     "floor": 0,
     "room": "I-B07-L0-R3",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B07-L0-R4-SEARCH",
     "point": [
      414.8,
      306.0
     ],
     "floor": 0,
     "room": "I-B07-L0-R4",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    }
   ],
   "npc_anchors": [
    {
     "id": "I-B07-NPC1",
     "floor": 0,
     "point": [
      389.2,
      274.0
     ],
     "purpose": "primary dialogue/mission NPC"
    },
    {
     "id": "I-B07-NPC2",
     "floor": 0,
     "point": [
      414.8,
      274.0
     ],
     "purpose": "optional civilian or worker"
    }
   ],
   "approach": {
    "centerline": [
     [
      402.0,
      258
     ],
     [
      402.0,
      240.0
     ]
    ],
    "width_m": 3,
    "kind": "pedestrian or service apron; yield at road; do not block lanes"
   }
  },
  {
   "id": "I-B08",
   "name": "Emergency station",
   "bounds": [
    144,
    418,
    234,
    462
   ],
   "entrance": [
    189.0,
    418
   ],
   "entrance_side": "N",
   "kind": "clinic",
   "room_program": [
    "Reception",
    "Treatment",
    "Medical store",
    "Staff"
   ],
   "mission": "Help injured dock worker; medical supplies",
   "assets": "beds, med cabinets, seats, desk",
   "levels": 1,
   "enterable": true,
   "interiors": [
    {
     "level": 0,
     "elevation_m": 0.0,
     "corridor": [
      187.4,
      418,
      190.6,
      462
     ],
     "rooms": [
      {
       "id": "I-B08-L0-R1",
       "name": "Reception",
       "bounds": [
        144,
        418,
        187.4,
        440.0
       ],
       "door": [
        187.4,
        429.0
       ],
       "door_segment": [
        [
         187.4,
         428.1
        ],
        [
         187.4,
         429.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          145.4,
          419.4,
          149.0,
          420.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          182.4,
          419.4,
          186.0,
          420.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          145.4,
          437.4,
          149.0,
          438.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          182.4,
          437.4,
          186.0,
          438.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          152.582,
          422.95,
          155.382,
          424.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          152.582,
          433.95,
          155.382,
          435.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          174.282,
          422.95,
          177.082,
          424.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          174.282,
          433.95,
          177.082,
          435.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        165.7,
        429.0
       ]
      },
      {
       "id": "I-B08-L0-R2",
       "name": "Treatment",
       "bounds": [
        190.6,
        418,
        234,
        440.0
       ],
       "door": [
        190.6,
        429.0
       ],
       "door_segment": [
        [
         190.6,
         428.1
        ],
        [
         190.6,
         429.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "treatment cot",
         "bounds": [
          192.0,
          419.4,
          195.6,
          420.6
         ],
         "height_m": 1.1
        },
        {
         "name": "medical cabinet",
         "bounds": [
          229.0,
          419.4,
          232.6,
          420.6
         ],
         "height_m": 1.1
        },
        {
         "name": "exam table",
         "bounds": [
          192.0,
          437.4,
          195.6,
          438.6
         ],
         "height_m": 1.1
        },
        {
         "name": "treatment cot",
         "bounds": [
          229.0,
          437.4,
          232.6,
          438.6
         ],
         "height_m": 1.1
        },
        {
         "name": "medical cabinet",
         "bounds": [
          199.182,
          422.95,
          201.982,
          424.05
         ],
         "height_m": 1.1
        },
        {
         "name": "medical cabinet",
         "bounds": [
          199.182,
          433.95,
          201.982,
          435.05
         ],
         "height_m": 1.1
        },
        {
         "name": "medical cabinet",
         "bounds": [
          220.882,
          422.95,
          223.682,
          424.05
         ],
         "height_m": 1.1
        },
        {
         "name": "medical cabinet",
         "bounds": [
          220.882,
          433.95,
          223.682,
          435.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        212.3,
        429.0
       ]
      },
      {
       "id": "I-B08-L0-R3",
       "name": "Medical store",
       "bounds": [
        144,
        440.0,
        187.4,
        462
       ],
       "door": [
        187.4,
        451.0
       ],
       "door_segment": [
        [
         187.4,
         450.1
        ],
        [
         187.4,
         451.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "treatment cot",
         "bounds": [
          145.4,
          441.4,
          149.0,
          442.6
         ],
         "height_m": 1.1
        },
        {
         "name": "medical cabinet",
         "bounds": [
          182.4,
          441.4,
          186.0,
          442.6
         ],
         "height_m": 1.1
        },
        {
         "name": "exam table",
         "bounds": [
          145.4,
          459.4,
          149.0,
          460.6
         ],
         "height_m": 1.1
        },
        {
         "name": "treatment cot",
         "bounds": [
          182.4,
          459.4,
          186.0,
          460.6
         ],
         "height_m": 1.1
        },
        {
         "name": "medical cabinet",
         "bounds": [
          152.582,
          444.95,
          155.382,
          446.05
         ],
         "height_m": 1.1
        },
        {
         "name": "medical cabinet",
         "bounds": [
          152.582,
          455.95,
          155.382,
          457.05
         ],
         "height_m": 1.1
        },
        {
         "name": "medical cabinet",
         "bounds": [
          174.282,
          444.95,
          177.082,
          446.05
         ],
         "height_m": 1.1
        },
        {
         "name": "medical cabinet",
         "bounds": [
          174.282,
          455.95,
          177.082,
          457.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        165.7,
        451.0
       ]
      },
      {
       "id": "I-B08-L0-R4",
       "name": "Staff",
       "bounds": [
        190.6,
        440.0,
        234,
        462
       ],
       "door": [
        190.6,
        451.0
       ],
       "door_segment": [
        [
         190.6,
         450.1
        ],
        [
         190.6,
         451.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          192.0,
          441.4,
          195.6,
          442.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          229.0,
          441.4,
          232.6,
          442.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          192.0,
          459.4,
          195.6,
          460.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          229.0,
          459.4,
          232.6,
          460.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          199.182,
          444.95,
          201.982,
          446.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          199.182,
          455.95,
          201.982,
          457.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          220.882,
          444.95,
          223.682,
          446.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          220.882,
          455.95,
          223.682,
          457.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        212.3,
        451.0
       ]
      }
     ],
     "circulation_cores": [],
     "exterior_door": {
      "point": [
       189.0,
       418
      ],
      "width_m": 2.4,
      "segment": [
       [
        187.8,
        418
       ],
       [
        190.2,
        418
       ]
      ]
     }
    }
   ],
   "height_m": 4.0,
   "discovery_anchors": [
    {
     "id": "I-B08-L0-R1-SEARCH",
     "point": [
      165.7,
      429.0
     ],
     "floor": 0,
     "room": "I-B08-L0-R1",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B08-L0-R2-SEARCH",
     "point": [
      212.3,
      429.0
     ],
     "floor": 0,
     "room": "I-B08-L0-R2",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B08-L0-R3-SEARCH",
     "point": [
      165.7,
      451.0
     ],
     "floor": 0,
     "room": "I-B08-L0-R3",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B08-L0-R4-SEARCH",
     "point": [
      212.3,
      451.0
     ],
     "floor": 0,
     "room": "I-B08-L0-R4",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    }
   ],
   "npc_anchors": [
    {
     "id": "I-B08-NPC1",
     "floor": 0,
     "point": [
      165.7,
      429.0
     ],
     "purpose": "primary dialogue/mission NPC"
    },
    {
     "id": "I-B08-NPC2",
     "floor": 0,
     "point": [
      212.3,
      429.0
     ],
     "purpose": "optional civilian or worker"
    }
   ],
   "approach": {
    "centerline": [
     [
      189.0,
      418
     ],
     [
      189.0,
      400.0
     ]
    ],
    "width_m": 3,
    "kind": "pedestrian or service apron; yield at road; do not block lanes"
   }
  },
  {
   "id": "I-B09",
   "name": "Customs shed",
   "bounds": [
    250,
    418,
    336,
    462
   ],
   "entrance": [
    293.0,
    418
   ],
   "entrance_side": "N",
   "kind": "office",
   "room_program": [
    "Inspection",
    "Records",
    "Secured storage",
    "Staff"
   ],
   "mission": "Inspect flagged cargo; optional evidence",
   "assets": "inspection table, filing cabinets, cargo boxes",
   "levels": 1,
   "enterable": true,
   "interiors": [
    {
     "level": 0,
     "elevation_m": 0.0,
     "corridor": [
      291.4,
      418,
      294.6,
      462
     ],
     "rooms": [
      {
       "id": "I-B09-L0-R1",
       "name": "Inspection",
       "bounds": [
        250,
        418,
        291.4,
        440.0
       ],
       "door": [
        291.4,
        429.0
       ],
       "door_segment": [
        [
         291.4,
         428.1
        ],
        [
         291.4,
         429.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "work table",
         "bounds": [
          251.4,
          419.4,
          255.0,
          420.6
         ],
         "height_m": 1.1
        },
        {
         "name": "cabinet",
         "bounds": [
          286.4,
          419.4,
          290.0,
          420.6
         ],
         "height_m": 1.1
        },
        {
         "name": "equipment shelf",
         "bounds": [
          251.4,
          437.4,
          255.0,
          438.6
         ],
         "height_m": 1.1
        },
        {
         "name": "work table",
         "bounds": [
          286.4,
          437.4,
          290.0,
          438.6
         ],
         "height_m": 1.1
        },
        {
         "name": "cabinet",
         "bounds": [
          258.122,
          422.95,
          260.922,
          424.05
         ],
         "height_m": 1.1
        },
        {
         "name": "cabinet",
         "bounds": [
          258.122,
          433.95,
          260.922,
          435.05
         ],
         "height_m": 1.1
        },
        {
         "name": "cabinet",
         "bounds": [
          278.822,
          422.95,
          281.622,
          424.05
         ],
         "height_m": 1.1
        },
        {
         "name": "cabinet",
         "bounds": [
          278.822,
          433.95,
          281.622,
          435.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        270.7,
        429.0
       ]
      },
      {
       "id": "I-B09-L0-R2",
       "name": "Records",
       "bounds": [
        294.6,
        418,
        336,
        440.0
       ],
       "door": [
        294.6,
        429.0
       ],
       "door_segment": [
        [
         294.6,
         428.1
        ],
        [
         294.6,
         429.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          296.0,
          419.4,
          299.6,
          420.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          331.0,
          419.4,
          334.6,
          420.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          296.0,
          437.4,
          299.6,
          438.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          331.0,
          437.4,
          334.6,
          438.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          302.722,
          422.95,
          305.522,
          424.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          302.722,
          433.95,
          305.522,
          435.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          323.422,
          422.95,
          326.222,
          424.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          323.422,
          433.95,
          326.222,
          435.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        315.3,
        429.0
       ]
      },
      {
       "id": "I-B09-L0-R3",
       "name": "Secured storage",
       "bounds": [
        250,
        440.0,
        291.4,
        462
       ],
       "door": [
        291.4,
        451.0
       ],
       "door_segment": [
        [
         291.4,
         450.1
        ],
        [
         291.4,
         451.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "storage rack",
         "bounds": [
          251.4,
          441.4,
          255.0,
          442.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          286.4,
          441.4,
          290.0,
          442.6
         ],
         "height_m": 2.2
        },
        {
         "name": "crate stack",
         "bounds": [
          251.4,
          459.4,
          255.0,
          460.6
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          286.4,
          459.4,
          290.0,
          460.6
         ],
         "height_m": 2.2
        },
        {
         "name": "storage rack",
         "bounds": [
          258.122,
          444.95,
          260.922,
          446.05
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          258.122,
          455.95,
          260.922,
          457.05
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          278.822,
          444.95,
          281.622,
          446.05
         ],
         "height_m": 1.1
        },
        {
         "name": "storage rack",
         "bounds": [
          278.822,
          455.95,
          281.622,
          457.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        270.7,
        451.0
       ]
      },
      {
       "id": "I-B09-L0-R4",
       "name": "Staff",
       "bounds": [
        294.6,
        440.0,
        336,
        462
       ],
       "door": [
        294.6,
        451.0
       ],
       "door_segment": [
        [
         294.6,
         450.1
        ],
        [
         294.6,
         451.9
        ]
       ],
       "door_width": 1.8,
       "props": [
        {
         "name": "desk or counter",
         "bounds": [
          296.0,
          441.4,
          299.6,
          442.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          331.0,
          441.4,
          334.6,
          442.6
         ],
         "height_m": 1.1
        },
        {
         "name": "filing cabinet",
         "bounds": [
          296.0,
          459.4,
          299.6,
          460.6
         ],
         "height_m": 1.1
        },
        {
         "name": "desk or counter",
         "bounds": [
          331.0,
          459.4,
          334.6,
          460.6
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          302.722,
          444.95,
          305.522,
          446.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          302.722,
          455.95,
          305.522,
          457.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          323.422,
          444.95,
          326.222,
          446.05
         ],
         "height_m": 1.1
        },
        {
         "name": "seating",
         "bounds": [
          323.422,
          455.95,
          326.222,
          457.05
         ],
         "height_m": 1.1
        }
       ],
       "interaction_anchor": [
        315.3,
        451.0
       ]
      }
     ],
     "circulation_cores": [],
     "exterior_door": {
      "point": [
       293.0,
       418
      ],
      "width_m": 2.4,
      "segment": [
       [
        291.8,
        418
       ],
       [
        294.2,
        418
       ]
      ]
     }
    }
   ],
   "height_m": 4.0,
   "discovery_anchors": [
    {
     "id": "I-B09-L0-R1-SEARCH",
     "point": [
      270.7,
      429.0
     ],
     "floor": 0,
     "room": "I-B09-L0-R1",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B09-L0-R2-SEARCH",
     "point": [
      315.3,
      429.0
     ],
     "floor": 0,
     "room": "I-B09-L0-R2",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B09-L0-R3-SEARCH",
     "point": [
      270.7,
      451.0
     ],
     "floor": 0,
     "room": "I-B09-L0-R3",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    },
    {
     "id": "I-B09-L0-R4-SEARCH",
     "point": [
      315.3,
      451.0
     ],
     "floor": 0,
     "room": "I-B09-L0-R4",
     "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
    }
   ],
   "npc_anchors": [
    {
     "id": "I-B09-NPC1",
     "floor": 0,
     "point": [
      270.7,
      429.0
     ],
     "purpose": "primary dialogue/mission NPC"
    },
    {
     "id": "I-B09-NPC2",
     "floor": 0,
     "point": [
      315.3,
      429.0
     ],
     "purpose": "optional civilian or worker"
    }
   ],
   "approach": {
    "centerline": [
     [
      293.0,
      418
     ],
     [
      293.0,
      400.0
     ]
    ],
    "width_m": 3,
    "kind": "pedestrian or service apron; yield at road; do not block lanes"
   }
  }
 ],
 "gateways": [
  {
   "id": "G01",
   "name": "Factory NORTH link",
   "trigger": [
    120,
    480
   ],
   "arrival": [
    120,
    456
   ],
   "travel_mode": "foot/vehicle",
   "transition": "Security gate / short access road",
   "transition_id": "T01",
   "destination": "F00:NORTH"
  },
  {
   "id": "G02",
   "name": "Rural road",
   "trigger": [
    0,
    80
   ],
   "arrival": [
    24,
    80
   ],
   "travel_mode": "vehicle/foot",
   "transition": "Rural road approach",
   "transition_id": "T02",
   "destination": "R03:G01"
  },
  {
   "id": "G03",
   "name": "Highway ramp",
   "trigger": [
    360,
    0
   ],
   "arrival": [
    360,
    24
   ],
   "travel_mode": "vehicle",
   "transition": "Roadway travel scene",
   "transition_id": "T03",
   "destination": "R07:G01"
  },
  {
   "id": "G04",
   "name": "Bay departure",
   "trigger": [
    540,
    240
   ],
   "arrival": [
    510,
    240
   ],
   "travel_mode": "boat/foot",
   "transition": "Board / cast off",
   "transition_id": "T04",
   "destination": "R02:G01"
  }
 ],
 "missions": [
  {
   "id": "I-M1",
   "title": "Missing shipment",
   "anchors": [
    "I-B02",
    "I-B05",
    "A02"
   ],
   "flow": "Talk to dispatcher; inspect manifests; find shipment; return evidence.",
   "discovery_pool": [
    "manifest",
    "repair component",
    "medical supplies"
   ]
  },
  {
   "id": "I-M2",
   "title": "Clear the dock",
   "anchors": [
    "I-B06",
    "I-B07",
    "P02"
   ],
   "flow": "Help harbor staff; obtain legitimate access; prepare boat; choose departure.",
   "discovery_pool": [
    "boat key",
    "fuel",
    "life jacket"
   ]
  },
  {
   "id": "I-M3",
   "title": "Workers in trouble",
   "anchors": [
    "I-B08",
    "I-B03",
    "A03"
   ],
   "flow": "Assist civilians; resolve hostile looter encounter; escort to station.",
   "discovery_pool": [
    "bandage",
    "battery",
    "tools"
   ]
  }
 ],
 "events": [
  "Friendly workers at repair/port office, harbor dispatcher, mechanic, medical responder.",
  "After Cascade: disorganized looters at cargo stacks; later organized cargo thieves; civilians remain distinct.",
  "Keep cargo lanes accessible; use spawn volumes inside yards, never on required gate triggers."
 ],
 "assets": [],
 "asset_priority": [
  "Reuse actual repository meshes, directional textures, signage, NPC sheets and sounds before creating new assets. Match full material/scale identity.",
  "Create missing assets by archetype only, register stable IDs, and test desktop/mobile. Use supplied official logo only on Moonskai-owned locations."
 ]
};
