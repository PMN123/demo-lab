# Afterlight · lighthouse plates

Three original synthetic stills made programmatically from the same illustration. No photographs, stock assets, fonts or external services are used. The lamp, beam, glow and glints form the light layer. The missing frame uses an amber registration hatch over the dark pane.

Run `python3 paint.py` with Pillow to regenerate all three adjacent PNGs. The drawing uses seeded geometric shapes and a common paper texture. Two consecutive renders matched byte for byte on Python 3.14.2 with Pillow 12.1.0. Encoding or rasterization may differ across library versions. All are 960×540 RGB PNGs without custom metadata.

Sample the 25 pixels centered at **(704, 128)** in zero-based image coordinates, x=702…706, y=126…130. The Pillow crop box is `(702, 126, 707, 131)`. The following measurements use Pillow's grayscale conversion.

| Plate | Mean luma | Minimum | Maximum | Description |
| --- | ---: | ---: | ---: | --- |
| light-on.png | 250.80 | 242 | 254 | The lighthouse casts a golden beam left over the bay. |
| light-off.png | 42.96 | 32 | 54 | A dark lantern overlooks a sailboat and a setting sun. |
| light-gap.png | 83.76 | 25 | 209 | Amber diagonal lines mark the missing lantern signal. |

The gap is an illustration of missing data. Exclude it from the available samples. A simple mean threshold at 128 separates the two intact states but would misclassify the hatch as a dark observation. The gap differs from the dark plate only inside the box (681, 107, 727, 148), including the antialiased edges.
