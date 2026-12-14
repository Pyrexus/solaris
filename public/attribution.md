# SOLARIS · Image credits

The renderer combines the following locally hosted maps with simulated lighting,
atmospheres and motion. Color, brightness and contrast vary with the lighting
model. The maps illustrate surface or atmospheric features and can contain
reconstructed terrain, especially where spacecraft coverage is incomplete.

The WebP versions in `preview/` and `dock/` are reduced copies of the images
credited below. Previews are 512 or 256 pixels wide and dock icons are 64 pixels wide.

## Solar System Scope

[Solar System Scope texture collection](https://www.solarsystemscope.com/textures/)
by Solar System Scope, licensed under
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
The collection incorporates NASA imagery and elevation data, including Blue Marble.

The following files in `textures/` use the collection's 2K maps.

| Local file | Source map and changes |
| --- | --- |
| sun.jpg, mercury.jpg, moon.jpg, mars.jpg | Corresponding 2K JPEGs, recompressed |
| venus.jpg | 2k_venus_atmosphere.jpg |
| earth.jpg, night.jpg | 2k_earth_daymap.jpg and 2k_earth_nightmap.jpg |
| earth-normal.webp, earth-specular.webp | 2k Earth normal and specular maps, converted to WebP |
| clouds.jpg | 2k_earth_clouds.jpg, converted to grayscale and recompressed |
| jupiter.jpg, saturn.jpg, uranus.jpg, neptune.jpg | Corresponding 2K JPEGs |
| rings.png | 2k_saturn_ring_alpha.png |
| ceres.jpg, eris.jpg, haumea.jpg, makemake.jpg | Corresponding 2K fictional maps, resized to 1024 × 512 and recompressed |

The four fictional dwarf planet maps are artistic interpretations.

The four 4096 × 2048 WebP maps in `textures/detail/` are resized from the same
collection's 8K originals, `8k_earth_daymap.jpg`, `8k_mars.jpg`, `8k_mercury.jpg`
and `8k_moon.jpg`. The asteroid shapes and surface grain are generated in code.

## NASA

The following maps come from models credited to NASA Visualization Technology
Applications and Development (VTAD). SOLARIS extracts each model's base-color
texture, resizes it to 1024 × 512 and encodes it as a JPEG named for the body.

- [Pluto](https://science.nasa.gov/resource/pluto-3d-model/)
- [Io](https://science.nasa.gov/resource/io-3d-model/)
- [Europa](https://science.nasa.gov/resource/europa-3d-model/)
- [Ganymede](https://science.nasa.gov/resource/ganymede-3d-model/)
- [Callisto](https://science.nasa.gov/resource/callisto-3d-model/)
- [Titan](https://science.nasa.gov/resource/titan-3d-model/)
- [Rhea](https://science.nasa.gov/resource/rhea-3d-model/)
- [Enceladus](https://science.nasa.gov/resource/enceladus-3d-model/)
- [Triton](https://science.nasa.gov/resource/triton-3d-model/)

These materials appear for educational and informational purposes under
[NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/).
NASA does not sponsor or endorse this independent project.
