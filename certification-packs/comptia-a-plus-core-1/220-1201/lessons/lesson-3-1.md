Technicians replace laptop screens, recommend monitors, and troubleshoot dim or flickering displays all the time. Knowing how each display technology makes light and what the spec-sheet numbers really mean lets you pick the right panel and diagnose the right part.

## How a display makes an image

Every flat-panel display is a grid of **pixels**, and each pixel is made of red, green, and blue **subpixels**. Varying the brightness of those three subpixels produces every color you see. The big difference between technologies is *where the light comes from*:

- **Transmissive** displays (LCD) put a light source behind the panel and use liquid crystals as shutters to block or pass that light.
- **Emissive** displays (OLED) make each subpixel produce its own light, so no separate backlight is needed.

## LCD and its panel types

A **liquid crystal display (LCD)** sandwiches liquid crystals between polarizing filters. Applying a voltage twists or untwists the crystals, changing how much backlight passes through each subpixel. Because the backlight is always on behind the panel, an LCD can never produce a perfectly black pixel; some light always leaks through.

LCDs come in three main panel types, which differ in how the crystals are arranged and switched:

| Panel type | Strengths | Weaknesses | Typical use |
|---|---|---|---|
| **TN** (twisted nematic) | Fastest response times, lowest cost | Narrow viewing angles, weaker color accuracy | Budget monitors, older competitive gaming screens |
| **IPS** (in-plane switching) | Wide viewing angles, accurate and consistent color | Historically slower response, lower contrast, some "glow" in dark scenes | Photo and design work, most mid-range and premium laptops |
| **VA** (vertical alignment) | Highest contrast and deepest blacks of the three | Can show smearing in fast motion; viewing angles between TN and IPS | Media and general use, many curved monitors |

A quick way to remember them: **TN** is about speed and price, **IPS** is about color and angles, and **VA** is about contrast.

### Backlights and the inverter

Older LCDs used a **cold cathode fluorescent lamp (CCFL)** as the backlight. A CCFL needs high-voltage AC, but a laptop supplies low-voltage DC, so these displays include an **inverter** board that converts DC to the AC the lamp needs. A failed inverter or CCFL is the classic cause of a laptop screen that is extremely dim but still shows a faint image when you shine a flashlight on it.

Modern LCDs use **LED backlights**, which run on DC directly, so they do not need an inverter. If a question mentions an inverter, it is describing an older CCFL-backlit display.

### Mini-LED

**Mini-LED** is still an LCD. Instead of a few edge-mounted LEDs, the backlight is made of thousands of very small LEDs grouped into many **local dimming zones**. Zones behind dark parts of the image can dim or switch off, which greatly improves contrast and HDR brightness. Very bright objects on a dark background can show a faint halo ("blooming") because a zone is larger than a single pixel.

## OLED

In an **organic light-emitting diode (OLED)** display, each subpixel is an organic compound that glows when current flows through it. There is no backlight, which gives OLED several advantages:

- **True black**: a pixel that is off emits no light at all, giving extremely high contrast.
- **Very fast response** and wide viewing angles.
- **Thin and flexible** panels, used in phones, foldables, and premium laptops.

The trade-offs are cost and **burn-in**: if static content such as a taskbar or a channel logo stays on screen for very long periods, those subpixels can age unevenly and leave a permanent ghost image. Vendors add mitigations such as pixel shifting, but the risk is why OLED is less common for always-on signage.

| Feature | LCD (LED-backlit) | Mini-LED LCD | OLED |
|---|---|---|---|
| Light source | Backlight | Backlight with many dimming zones | Each subpixel emits light |
| Black level | Gray-ish | Much better, some blooming | Perfect black |
| Burn-in risk | Very low | Very low | Possible with static images |
| Inverter needed | No (only CCFL LCDs need one) | No | No |

## Touch screens and digitizers

A **touch screen** combines a display with a **digitizer**, the layer that senses where you touch and converts it into input coordinates. Most phones, tablets, and touch laptops use **capacitive** digitizers, which sense the electrical properties of a finger and support multi-touch. Some devices also support an active stylus with pressure sensitivity.

For repairs, the digitizer is sometimes a separate layer from the display panel and sometimes fused to it. A cracked glass that still shows a perfect image but will not respond to touch in one area points to the digitizer; a screen that responds to touch but shows lines or dead areas points to the display panel. Whether you can replace one without the other depends on the device model.

## Display attributes

### Screen resolution

**Resolution** is the number of pixels horizontally by vertically. Common values:

| Name | Resolution |
|---|---|
| HD (720p) | 1280 x 720 |
| Full HD (1080p) | 1920 x 1080 |
| QHD (1440p) | 2560 x 1440 |
| 4K UHD | 3840 x 2160 |

LCD and OLED panels have a fixed number of physical pixels, called the **native resolution**. Setting the operating system to a different resolution forces the display to scale the image, which usually looks soft or blurry. When text looks fuzzy on a flat panel, first check that it is set to native resolution.

### Pixel density

**Pixel density** is measured in **pixels per inch (PPI)**. It depends on both resolution and physical size: a 1920 x 1080 image on a 6-inch phone has far higher density than the same resolution on a 27-inch monitor. Higher density looks sharper but makes interface elements tiny, which is why operating systems offer **scaling** (for example 125% or 150%) on high-density screens.

### Refresh rate

**Refresh rate** is how many times per second the display redraws the image, measured in **hertz (Hz)**. 60 Hz is the standard baseline; gaming and premium displays offer 120, 144, 165, 240 Hz or more for smoother motion. The graphics card must be able to output that rate, and the cable and port must support the required bandwidth. A 144 Hz monitor running at 60 Hz is a common finding: the setting was never changed in the OS, or the cable cannot carry the higher rate at that resolution.

Do not confuse refresh rate with **response time**, which is how quickly a pixel can change from one color to another, measured in milliseconds. Refresh rate is how often the picture updates; response time is how fast each pixel keeps up.

### Color gamut

**Color gamut** is the range of colors a display can reproduce, usually expressed as a percentage of a standard color space:

- **sRGB**: the common standard for web content and general computing.
- **DCI-P3**: a wider gamut used for cinema and HDR video.
- **Adobe RGB**: a wider gamut used in professional photography and print work.

A designer doing print work would want a monitor covering a high percentage of Adobe RGB; an office worker is fine with good sRGB coverage. Wide gamut alone does not guarantee accuracy; the display also needs to be calibrated.

## Exam tips

- An **inverter** belongs to a CCFL-backlit LCD. LED-backlit LCDs, Mini-LED, and OLED do not use one.
- **Mini-LED is a type of LCD backlight**, not a self-emissive technology like OLED.
- Match panel types by their strength: TN = speed and low cost, IPS = color and viewing angles, VA = contrast.
- **OLED** gives true blacks because it has no backlight, but static images can cause **burn-in**.
- Touch works but the image is bad: suspect the panel. Image is fine but touch fails: suspect the **digitizer**.
- Refresh rate (Hz) is not response time (ms), and blurry text on a flat panel often means it is not at **native resolution**.
