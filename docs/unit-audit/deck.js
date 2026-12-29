const deck = [
  {
    "title": "A balanced beam can still turn",
    "id": "beam",
    "setup": {
      "span_mm": 800,
      "display_max_N": 1.3
    },
    "readings": [
      "force,force_unit,x,x_unit",
      "1.2,N,15,cm",
      "800,mN,600,mm",
      "0.4,N,0.70,m"
    ],
    "checks": [
      {
        "id": "force",
        "description": "Vertical force residual",
        "source": "/app/input/series.csv, all loads",
        "op": "==",
        "limit": 0,
        "unit": "N",
        "tolerance": 1e-08
      },
      {
        "id": "pivot",
        "description": "Left-end moment residual divided by span",
        "source": "/app/input/series.csv, positions and units",
        "op": "==",
        "limit": 0,
        "unit": "N",
        "tolerance": 1e-08
      },
      {
        "id": "margin",
        "description": "Headroom agrees with the larger reading",
        "source": "/app/input/setup.json, display_max_N",
        "op": "==",
        "limit": 0,
        "unit": "N",
        "tolerance": 1e-08
      },
      {
        "id": "range",
        "description": "Both readings fit the display",
        "source": "/app/input/setup.json, display_max_N",
        "op": "<=",
        "limit": 1.3,
        "unit": "N",
        "tolerance": 0
      }
    ],
    "insight": "Reading 15 cm as 15 mm preserves total force but shifts the load to the wrong support.",
    "options": [
      {
        "values": {
          "left_N": 1.4275,
          "right_N": 0.9725,
          "headroom_mN": -127.5
        },
        "failed": [
          "pivot",
          "range"
        ]
      },
      {
        "values": {
          "left_N": 1.225,
          "right_N": 1.175,
          "headroom_mN": 75
        },
        "failed": []
      }
    ]
  },
  {
    "title": "Overflow before withdrawal",
    "id": "tray",
    "setup": {
      "length_cm": 60,
      "width_cm": 40,
      "capacity_mL": 1200,
      "initial_mL": 300,
      "minimum_mark_L": 0.65
    },
    "readings": [
      "depth,unit,withdraw_mL",
      "4,mm,600",
      "0.2,cm,100",
      "2,mm,500"
    ],
    "checks": [
      {
        "id": "inflow",
        "description": "Integrated rain volume residual",
        "source": "/app/input/series.csv, depth and unit",
        "op": "==",
        "limit": 0,
        "unit": "mL",
        "tolerance": 1e-08
      },
      {
        "id": "ledger",
        "description": "Conservation across saved volumes",
        "source": "/app/input/series.csv, withdraw_mL",
        "op": "==",
        "limit": 0,
        "unit": "mL",
        "tolerance": 1e-08
      },
      {
        "id": "spill",
        "description": "Overflow from the ordered pulses",
        "source": "/app/input/setup.json, capacity_mL",
        "op": "==",
        "limit": 0,
        "unit": "mL",
        "tolerance": 1e-08
      },
      {
        "id": "mark",
        "description": "Final reading reaches the display mark",
        "source": "/app/input/setup.json, minimum_mark_L",
        "op": ">=",
        "limit": 0.65,
        "unit": "L",
        "tolerance": 0
      }
    ],
    "insight": "Treating the middle 0.2 cm pulse as 0.2 mm balances the ledger but misses the second spill.",
    "options": [
      {
        "values": {
          "inflow_mL": 1920,
          "spill_mL": 320,
          "stored_mL": 700
        },
        "failed": []
      },
      {
        "values": {
          "inflow_mL": 1488,
          "spill_mL": 60,
          "stored_mL": 528
        },
        "failed": [
          "inflow",
          "mark",
          "spill"
        ]
      }
    ]
  },
  {
    "title": "A short peak and a long idle",
    "id": "sensor",
    "setup": {
      "voltage_V": 3,
      "mean_budget_W": 0.003
    },
    "readings": [
      "mode,current,current_unit,duration,time_unit",
      "sample,2,mA,200,ms",
      "readout,10,mA,50,ms",
      "idle,500,uA,1.75,s"
    ],
    "checks": [
      {
        "id": "energy",
        "description": "Voltage times integrated charge",
        "source": "/app/input/series.csv, current and duration",
        "op": "==",
        "limit": 0,
        "unit": "J",
        "tolerance": 1e-10
      },
      {
        "id": "time",
        "description": "Average power times cycle length matches saved energy",
        "source": "/app/input/series.csv, duration and time_unit",
        "op": "==",
        "limit": 0,
        "unit": "J",
        "tolerance": 1e-10
      },
      {
        "id": "largest",
        "description": "Largest single interval energy",
        "source": "/app/input/series.csv, per-mode energy",
        "op": "==",
        "limit": 0,
        "unit": "J",
        "tolerance": 1e-10
      },
      {
        "id": "budget",
        "description": "Time average fits the simulated budget",
        "source": "/app/input/setup.json, mean_budget_W",
        "op": "<=",
        "limit": 0.003,
        "unit": "W",
        "tolerance": 0
      }
    ],
    "insight": "Averaging three mode powers equally gives a 50 ms peak the same weight as 1.75 s of idle.",
    "options": [
      {
        "values": {
          "energy_J": 0.005325,
          "mean_mW": 2.6625,
          "largest_J": 0.002625
        },
        "failed": []
      },
      {
        "values": {
          "energy_J": 0.005325,
          "mean_mW": 12.5,
          "largest_J": 0.002625
        },
        "failed": [
          "budget",
          "time"
        ]
      }
    ]
  },
  {
    "title": "A signed force trace",
    "id": "cart",
    "setup": {
      "mass_g": 500,
      "start_speed_m_per_s": 0.2,
      "scale_max_m_per_s": 0.95
    },
    "readings": [
      "x_mm,force_N",
      "0,0",
      "200,0.4",
      "500,0.4",
      "800,-0.2"
    ],
    "checks": [
      {
        "id": "area",
        "description": "Signed area under the force trace",
        "source": "/app/input/series.csv, x_mm and force_N",
        "op": "==",
        "limit": 0,
        "unit": "J",
        "tolerance": 1e-08
      },
      {
        "id": "gain",
        "description": "Saved work agrees with the gain in kinetic energy",
        "source": "/app/input/setup.json, mass_g and start_speed_m_per_s",
        "op": "==",
        "limit": 0,
        "unit": "J",
        "tolerance": 1e-08
      },
      {
        "id": "speed",
        "description": "Final speed recovers the reported final energy",
        "source": "/app/input/setup.json, mass_g",
        "op": "==",
        "limit": 0,
        "unit": "J",
        "tolerance": 1e-08
      },
      {
        "id": "scale",
        "description": "Speed fits the animation scale",
        "source": "/app/input/setup.json, scale_max_m_per_s",
        "op": "<=",
        "limit": 0.95,
        "unit": "m/s",
        "tolerance": 0
      }
    ],
    "insight": "Taking the magnitude of the last force sample inflates work while preserving internal energy consistency.",
    "options": [
      {
        "values": {
          "work_J": 0.25,
          "final_J": 0.26,
          "speed_m_per_s": 1.019803902718557
        },
        "failed": [
          "area",
          "scale"
        ]
      },
      {
        "values": {
          "work_J": 0.19,
          "final_J": 0.2,
          "speed_m_per_s": 0.8944271909999159
        },
        "failed": []
      }
    ]
  }
]
