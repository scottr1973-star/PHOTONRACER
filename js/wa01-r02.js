// World Construction Atlas WA-01, region R02
const bayPlan={
  "id": "R02",
  "name": "Bay and islands",
  "bounds": [
    0,
    0,
    1200,
    800
  ],
  "grid_m": 100,
  "description": "Navigable water, west industrial shore and east city shore. Regional travel loads on departure and arrival, not between every boat movement.",
  "roads": [
    {
      "id": "B01",
      "name": "Marked shipping channel",
      "centerline": [
        [
          160,
          400
        ],
        [
          600,
          400
        ],
        [
          1040,
          400
        ]
      ],
      "width_m": 90,
      "kind": "boat",
      "elevation_m": 0
    },
    {
      "id": "B02",
      "name": "Beacon approach",
      "centerline": [
        [
          480,
          400
        ],
        [
          490,
          275
        ]
      ],
      "width_m": 30,
      "kind": "boat",
      "elevation_m": 0
    },
    {
      "id": "B03",
      "name": "Shelter approach",
      "centerline": [
        [
          790,
          400
        ],
        [
          790,
          540
        ]
      ],
      "width_m": 30,
      "kind": "boat",
      "elevation_m": 0
    }
  ],
  "areas": [
    {
      "id": "W01",
      "name": "Navigable bay",
      "bounds": [
        0,
        0,
        1200,
        800
      ],
      "kind": "water",
      "detail": ""
    },
    {
      "id": "A01",
      "name": "West harbor land",
      "bounds": [
        0,
        280,
        100,
        520
      ],
      "kind": "open",
      "detail": ""
    },
    {
      "id": "A02",
      "name": "East terminal land",
      "bounds": [
        1100,
        280,
        1200,
        520
      ],
      "kind": "open",
      "detail": ""
    },
    {
      "id": "P01",
      "name": "West jetty",
      "bounds": [
        100,
        382,
        160,
        418
      ],
      "kind": "service",
      "detail": ""
    },
    {
      "id": "P02",
      "name": "East jetty",
      "bounds": [
        1040,
        382,
        1100,
        418
      ],
      "kind": "service",
      "detail": ""
    },
    {
      "id": "A03",
      "name": "Beacon island",
      "bounds": [
        420,
        100,
        560,
        235
      ],
      "kind": "open",
      "detail": ""
    },
    {
      "id": "A04",
      "name": "Shelter island",
      "bounds": [
        730,
        580,
        870,
        730
      ],
      "kind": "open",
      "detail": ""
    },
    {
      "id": "P03",
      "name": "Beacon dock",
      "bounds": [
        475,
        235,
        505,
        275
      ],
      "kind": "service",
      "detail": ""
    },
    {
      "id": "P04",
      "name": "Shelter dock",
      "bounds": [
        775,
        540,
        805,
        580
      ],
      "kind": "service",
      "detail": ""
    },
    {
      "id": "A05",
      "name": "Floating cargo search",
      "bounds": [
        540,
        500,
        660,
        560
      ],
      "kind": "water",
      "detail": "Drifting recoverable cargo; not a collision box"
    }
  ],
  "buildings": [
    {
      "id": "B-B01",
      "name": "Beacon hut",
      "bounds": [
        450,
        135,
        530,
        185
      ],
      "entrance": [
        490.0,
        185
      ],
      "entrance_side": "S",
      "kind": "utility",
      "room_program": [
        "Control",
        "Battery room",
        "Tools",
        "Stores"
      ],
      "mission": "Restore beacon; inspect signal log",
      "assets": "console, radio, cables, battery rack",
      "levels": 1,
      "enterable": true,
      "interiors": [
        {
          "level": 0,
          "elevation_m": 0.0,
          "corridor": [
            488.4,
            135,
            491.6,
            185
          ],
          "rooms": [
            {
              "id": "B-B01-L0-R1",
              "name": "Control",
              "bounds": [
                491.6,
                160.0,
                530,
                185
              ],
              "door": [
                491.6,
                172.5
              ],
              "door_segment": [
                [
                  491.6,
                  173.4
                ],
                [
                  491.6,
                  171.6
                ]
              ],
              "door_width": 1.8,
              "props": [
                {
                  "name": "desk or counter",
                  "bounds": [
                    525.0,
                    182.4,
                    528.6,
                    183.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "seating",
                  "bounds": [
                    493.0,
                    182.4,
                    496.6,
                    183.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "filing cabinet",
                  "bounds": [
                    525.0,
                    161.4,
                    528.6,
                    162.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "desk or counter",
                  "bounds": [
                    493.0,
                    161.4,
                    496.6,
                    162.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "seating",
                  "bounds": [
                    519.768,
                    178.2,
                    522.568,
                    179.3
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "seating",
                  "bounds": [
                    519.768,
                    165.7,
                    522.568,
                    166.8
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "seating",
                  "bounds": [
                    500.568,
                    178.2,
                    503.368,
                    179.3
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "seating",
                  "bounds": [
                    500.568,
                    165.7,
                    503.368,
                    166.8
                  ],
                  "height_m": 1.1
                }
              ],
              "interaction_anchor": [
                510.8,
                172.5
              ]
            },
            {
              "id": "B-B01-L0-R2",
              "name": "Battery room",
              "bounds": [
                450,
                160.0,
                488.4,
                185
              ],
              "door": [
                488.4,
                172.5
              ],
              "door_segment": [
                [
                  488.4,
                  173.4
                ],
                [
                  488.4,
                  171.6
                ]
              ],
              "door_width": 1.8,
              "props": [
                {
                  "name": "equipment bank",
                  "bounds": [
                    483.4,
                    182.4,
                    487.0,
                    183.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "service console",
                  "bounds": [
                    451.4,
                    182.4,
                    455.0,
                    183.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "parts rack",
                  "bounds": [
                    483.4,
                    161.4,
                    487.0,
                    162.6
                  ],
                  "height_m": 2.2
                },
                {
                  "name": "equipment bank",
                  "bounds": [
                    451.4,
                    161.4,
                    455.0,
                    162.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "service console",
                  "bounds": [
                    478.168,
                    178.2,
                    480.968,
                    179.3
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "service console",
                  "bounds": [
                    478.168,
                    165.7,
                    480.968,
                    166.8
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "service console",
                  "bounds": [
                    458.968,
                    178.2,
                    461.768,
                    179.3
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "service console",
                  "bounds": [
                    458.968,
                    165.7,
                    461.768,
                    166.8
                  ],
                  "height_m": 1.1
                }
              ],
              "interaction_anchor": [
                469.2,
                172.5
              ]
            },
            {
              "id": "B-B01-L0-R3",
              "name": "Tools",
              "bounds": [
                491.6,
                135,
                530,
                160.0
              ],
              "door": [
                491.6,
                147.5
              ],
              "door_segment": [
                [
                  491.6,
                  148.4
                ],
                [
                  491.6,
                  146.6
                ]
              ],
              "door_width": 1.8,
              "props": [
                {
                  "name": "workbench",
                  "bounds": [
                    525.0,
                    157.4,
                    528.6,
                    158.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "tool chest",
                  "bounds": [
                    493.0,
                    157.4,
                    496.6,
                    158.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "parts rack",
                  "bounds": [
                    525.0,
                    136.4,
                    528.6,
                    137.6
                  ],
                  "height_m": 2.2
                },
                {
                  "name": "workbench",
                  "bounds": [
                    493.0,
                    136.4,
                    496.6,
                    137.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "tool chest",
                  "bounds": [
                    519.768,
                    153.2,
                    522.568,
                    154.3
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "tool chest",
                  "bounds": [
                    519.768,
                    140.7,
                    522.568,
                    141.8
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "tool chest",
                  "bounds": [
                    500.568,
                    153.2,
                    503.368,
                    154.3
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "tool chest",
                  "bounds": [
                    500.568,
                    140.7,
                    503.368,
                    141.8
                  ],
                  "height_m": 1.1
                }
              ],
              "interaction_anchor": [
                510.8,
                147.5
              ]
            },
            {
              "id": "B-B01-L0-R4",
              "name": "Stores",
              "bounds": [
                450,
                135,
                488.4,
                160.0
              ],
              "door": [
                488.4,
                147.5
              ],
              "door_segment": [
                [
                  488.4,
                  148.4
                ],
                [
                  488.4,
                  146.6
                ]
              ],
              "door_width": 1.8,
              "props": [
                {
                  "name": "storage rack",
                  "bounds": [
                    483.4,
                    157.4,
                    487.0,
                    158.6
                  ],
                  "height_m": 2.2
                },
                {
                  "name": "storage rack",
                  "bounds": [
                    451.4,
                    157.4,
                    455.0,
                    158.6
                  ],
                  "height_m": 2.2
                },
                {
                  "name": "crate stack",
                  "bounds": [
                    483.4,
                    136.4,
                    487.0,
                    137.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "storage rack",
                  "bounds": [
                    451.4,
                    136.4,
                    455.0,
                    137.6
                  ],
                  "height_m": 2.2
                },
                {
                  "name": "storage rack",
                  "bounds": [
                    478.168,
                    153.2,
                    480.968,
                    154.3
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "storage rack",
                  "bounds": [
                    478.168,
                    140.7,
                    480.968,
                    141.8
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "storage rack",
                  "bounds": [
                    458.968,
                    153.2,
                    461.768,
                    154.3
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "storage rack",
                  "bounds": [
                    458.968,
                    140.7,
                    461.768,
                    141.8
                  ],
                  "height_m": 1.1
                }
              ],
              "interaction_anchor": [
                469.2,
                147.5
              ]
            }
          ],
          "circulation_cores": [],
          "exterior_door": {
            "point": [
              490.0,
              185
            ],
            "width_m": 2.4,
            "segment": [
              [
                488.8,
                185
              ],
              [
                491.2,
                185
              ]
            ]
          }
        }
      ],
      "height_m": 4.0,
      "discovery_anchors": [
        {
          "id": "B-B01-L0-R1-SEARCH",
          "point": [
            510.8,
            172.5
          ],
          "floor": 0,
          "room": "B-B01-L0-R1",
          "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
        },
        {
          "id": "B-B01-L0-R2-SEARCH",
          "point": [
            469.2,
            172.5
          ],
          "floor": 0,
          "room": "B-B01-L0-R2",
          "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
        },
        {
          "id": "B-B01-L0-R3-SEARCH",
          "point": [
            510.8,
            147.5
          ],
          "floor": 0,
          "room": "B-B01-L0-R3",
          "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
        },
        {
          "id": "B-B01-L0-R4-SEARCH",
          "point": [
            469.2,
            147.5
          ],
          "floor": 0,
          "room": "B-B01-L0-R4",
          "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
        }
      ],
      "npc_anchors": [
        {
          "id": "B-B01-NPC1",
          "floor": 0,
          "point": [
            510.8,
            172.5
          ],
          "purpose": "primary dialogue/mission NPC"
        },
        {
          "id": "B-B01-NPC2",
          "floor": 0,
          "point": [
            469.2,
            172.5
          ],
          "purpose": "optional civilian or worker"
        }
      ],
      "approach": {
        "centerline": [
          [
            490.0,
            185
          ],
          [
            490.0,
            235
          ]
        ],
        "width_m": 3,
        "kind": "pedestrian or service apron; yield at road; do not block lanes"
      }
    },
    {
      "id": "B-B02",
      "name": "Rescue shelter",
      "bounds": [
        752,
        598,
        848,
        670
      ],
      "entrance": [
        800.0,
        598
      ],
      "entrance_side": "N",
      "kind": "clinic",
      "room_program": [
        "Reception",
        "First aid",
        "Radio",
        "Supplies"
      ],
      "mission": "Assist stranded passenger",
      "assets": "bench, medical kit, rescue equipment, radio",
      "levels": 1,
      "enterable": true,
      "interiors": [
        {
          "level": 0,
          "elevation_m": 0.0,
          "corridor": [
            798.4,
            598,
            801.6,
            670
          ],
          "rooms": [
            {
              "id": "B-B02-L0-R1",
              "name": "Reception",
              "bounds": [
                752,
                598,
                798.4,
                634.0
              ],
              "door": [
                798.4,
                616.0
              ],
              "door_segment": [
                [
                  798.4,
                  615.1
                ],
                [
                  798.4,
                  616.9
                ]
              ],
              "door_width": 1.8,
              "props": [
                {
                  "name": "desk or counter",
                  "bounds": [
                    753.4,
                    599.4,
                    757.0,
                    600.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "seating",
                  "bounds": [
                    793.4,
                    599.4,
                    797.0,
                    600.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "filing cabinet",
                  "bounds": [
                    753.4,
                    631.4,
                    757.0,
                    632.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "desk or counter",
                  "bounds": [
                    793.4,
                    631.4,
                    797.0,
                    632.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "seating",
                  "bounds": [
                    761.272,
                    606.45,
                    764.072,
                    607.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "seating",
                  "bounds": [
                    761.272,
                    624.45,
                    764.072,
                    625.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "seating",
                  "bounds": [
                    784.472,
                    606.45,
                    787.272,
                    607.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "seating",
                  "bounds": [
                    784.472,
                    624.45,
                    787.272,
                    625.55
                  ],
                  "height_m": 1.1
                }
              ],
              "interaction_anchor": [
                775.2,
                616.0
              ]
            },
            {
              "id": "B-B02-L0-R2",
              "name": "First aid",
              "bounds": [
                801.6,
                598,
                848,
                634.0
              ],
              "door": [
                801.6,
                616.0
              ],
              "door_segment": [
                [
                  801.6,
                  615.1
                ],
                [
                  801.6,
                  616.9
                ]
              ],
              "door_width": 1.8,
              "props": [
                {
                  "name": "treatment cot",
                  "bounds": [
                    803.0,
                    599.4,
                    806.6,
                    600.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "medical cabinet",
                  "bounds": [
                    843.0,
                    599.4,
                    846.6,
                    600.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "exam table",
                  "bounds": [
                    803.0,
                    631.4,
                    806.6,
                    632.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "treatment cot",
                  "bounds": [
                    843.0,
                    631.4,
                    846.6,
                    632.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "medical cabinet",
                  "bounds": [
                    810.872,
                    606.45,
                    813.672,
                    607.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "medical cabinet",
                  "bounds": [
                    810.872,
                    624.45,
                    813.672,
                    625.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "medical cabinet",
                  "bounds": [
                    834.072,
                    606.45,
                    836.872,
                    607.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "medical cabinet",
                  "bounds": [
                    834.072,
                    624.45,
                    836.872,
                    625.55
                  ],
                  "height_m": 1.1
                }
              ],
              "interaction_anchor": [
                824.8,
                616.0
              ]
            },
            {
              "id": "B-B02-L0-R3",
              "name": "Radio",
              "bounds": [
                752,
                634.0,
                798.4,
                670
              ],
              "door": [
                798.4,
                652.0
              ],
              "door_segment": [
                [
                  798.4,
                  651.1
                ],
                [
                  798.4,
                  652.9
                ]
              ],
              "door_width": 1.8,
              "props": [
                {
                  "name": "work table",
                  "bounds": [
                    753.4,
                    635.4,
                    757.0,
                    636.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "cabinet",
                  "bounds": [
                    793.4,
                    635.4,
                    797.0,
                    636.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "equipment shelf",
                  "bounds": [
                    753.4,
                    667.4,
                    757.0,
                    668.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "work table",
                  "bounds": [
                    793.4,
                    667.4,
                    797.0,
                    668.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "cabinet",
                  "bounds": [
                    761.272,
                    642.45,
                    764.072,
                    643.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "cabinet",
                  "bounds": [
                    761.272,
                    660.45,
                    764.072,
                    661.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "cabinet",
                  "bounds": [
                    784.472,
                    642.45,
                    787.272,
                    643.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "cabinet",
                  "bounds": [
                    784.472,
                    660.45,
                    787.272,
                    661.55
                  ],
                  "height_m": 1.1
                }
              ],
              "interaction_anchor": [
                775.2,
                652.0
              ]
            },
            {
              "id": "B-B02-L0-R4",
              "name": "Supplies",
              "bounds": [
                801.6,
                634.0,
                848,
                670
              ],
              "door": [
                801.6,
                652.0
              ],
              "door_segment": [
                [
                  801.6,
                  651.1
                ],
                [
                  801.6,
                  652.9
                ]
              ],
              "door_width": 1.8,
              "props": [
                {
                  "name": "work table",
                  "bounds": [
                    803.0,
                    635.4,
                    806.6,
                    636.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "cabinet",
                  "bounds": [
                    843.0,
                    635.4,
                    846.6,
                    636.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "equipment shelf",
                  "bounds": [
                    803.0,
                    667.4,
                    806.6,
                    668.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "work table",
                  "bounds": [
                    843.0,
                    667.4,
                    846.6,
                    668.6
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "cabinet",
                  "bounds": [
                    810.872,
                    642.45,
                    813.672,
                    643.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "cabinet",
                  "bounds": [
                    810.872,
                    660.45,
                    813.672,
                    661.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "cabinet",
                  "bounds": [
                    834.072,
                    642.45,
                    836.872,
                    643.55
                  ],
                  "height_m": 1.1
                },
                {
                  "name": "cabinet",
                  "bounds": [
                    834.072,
                    660.45,
                    836.872,
                    661.55
                  ],
                  "height_m": 1.1
                }
              ],
              "interaction_anchor": [
                824.8,
                652.0
              ]
            }
          ],
          "circulation_cores": [],
          "exterior_door": {
            "point": [
              800.0,
              598
            ],
            "width_m": 2.4,
            "segment": [
              [
                798.8,
                598
              ],
              [
                801.2,
                598
              ]
            ]
          }
        }
      ],
      "height_m": 4.0,
      "discovery_anchors": [
        {
          "id": "B-B02-L0-R1-SEARCH",
          "point": [
            775.2,
            616.0
          ],
          "floor": 0,
          "room": "B-B02-L0-R1",
          "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
        },
        {
          "id": "B-B02-L0-R2-SEARCH",
          "point": [
            824.8,
            616.0
          ],
          "floor": 0,
          "room": "B-B02-L0-R2",
          "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
        },
        {
          "id": "B-B02-L0-R3-SEARCH",
          "point": [
            775.2,
            652.0
          ],
          "floor": 0,
          "room": "B-B02-L0-R3",
          "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
        },
        {
          "id": "B-B02-L0-R4-SEARCH",
          "point": [
            824.8,
            652.0
          ],
          "floor": 0,
          "room": "B-B02-L0-R4",
          "searchable": "choose nearest matching furnished container, not loose respawn; attach to container once asset matched"
        }
      ],
      "npc_anchors": [
        {
          "id": "B-B02-NPC1",
          "floor": 0,
          "point": [
            775.2,
            616.0
          ],
          "purpose": "primary dialogue/mission NPC"
        },
        {
          "id": "B-B02-NPC2",
          "floor": 0,
          "point": [
            824.8,
            616.0
          ],
          "purpose": "optional civilian or worker"
        }
      ],
      "approach": {
        "centerline": [
          [
            800.0,
            598
          ],
          [
            800.0,
            580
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
      "name": "West industrial berth",
      "trigger": [
        160,
        400
      ],
      "arrival": [
        185,
        400
      ],
      "travel_mode": "boat",
      "transition": "Dock arrival / disembark",
      "transition_id": "T04",
      "destination": "R01:G04"
    },
    {
      "id": "G02",
      "name": "East city berth",
      "trigger": [
        1040,
        400
      ],
      "arrival": [
        1015,
        400
      ],
      "travel_mode": "boat",
      "transition": "Dock arrival / disembark",
      "transition_id": "T05",
      "destination": "R08:G01"
    }
  ],
  "missions": [
    {
      "id": "B-M1",
      "title": "Dark beacon",
      "anchors": [
        "B-B01",
        "P03"
      ],
      "flow": "Dock; investigate beacon; fit compatible part; restore signal.",
      "discovery_pool": [
        "battery",
        "fuse",
        "log"
      ]
    },
    {
      "id": "B-M2",
      "title": "Drifting cargo",
      "anchors": [
        "A05",
        "B-B02"
      ],
      "flow": "Recover floating cargo; assist stranded passenger; choose delivery port.",
      "discovery_pool": [
        "cargo tag",
        "medical kit",
        "salvage"
      ]
    }
  ],
  "events": [
    "Commercial boats and civilian fishermen while services operate.",
    "Later hostile smugglers and opportunists; safe passage and rescue remain possible.",
    "Keep marked route unobstructed; enforce land/water navigation and dock collision."
  ],
  "assets": [],
  "asset_priority": [
    "Reuse actual repository meshes, directional textures, signage, NPC sheets and sounds before creating new assets. Match full material/scale identity.",
    "Create missing assets by archetype only, register stable IDs, and test desktop/mobile. Use supplied official logo only on Moonskai-owned locations."
  ]
};
