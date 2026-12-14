# SOLARIS · Scientific notes

## How to read the numbers

The catalog gives rounded mean diameters in kilometers. Orbital distance is the semimajor axis measured from the center of the parent body. For moons the parent is their planet or dwarf planet. Distances change continuously along each ellipse. One astronomical unit equals 149,597,870.7 km.

Periods describe a full orbit or spin relative to distant stars. The solar rotation value represents the equator. Gas giants rotate at different rates across latitudes. Temperature refers to the solar photosphere, the solid surface or a reference level in a giant planet's atmosphere. NASA reports a median for Mars. A dash means a value is omitted. Composition lists the main gases or traces in a very thin exosphere.

Confirmed moon counts are a snapshot of the JPL catalog consulted on December 14, 2026. Discoveries and revisions can change them. The simulation shows a selection of 22 moons.

## Model and limits

The simulation advances the mean anomaly uniformly in time and solves Kepler’s equation for each elliptical orbit. Orbits are fixed and share one simulation clock. The solar system reference epoch is noon on January 1, 2000 (J2000). Dwarf planet elements are propagated from their own epochs. Positions are approximate and unsuitable for predicting transits, eclipses or spacecraft trajectories.

The Earth–Moon barycenter approximates Earth’s orbit. The Moon uses the ecliptic as its reference plane. Other satellites use the parent equator as an approximation to their reference planes. Spin axes and initial surface longitudes are illustrative. Moons use synchronous spin periods. Where pole data are uncertain, the model uses an upright axis. The model omits orbital precession, gravitational perturbations, barycentric wobble and light travel time.

## Sources

- [JPL approximate planetary positions](https://ssd.jpl.nasa.gov/planets/approx_pos.html) supplies the J2000 orbital elements from Table 1. SOLARIS holds these elements fixed except for orbital phase.
- [JPL Small-Body Database](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) supplies osculating elements for Ceres (1), Haumea (136108), Makemake (136472) and Eris (136199) at JD 2461200.5 and Pluto (134340) at JD 2457588.5.
- [JPL planetary physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html) and [NASA planetary fact sheets](https://nssdc.gsfc.nasa.gov/planetary/planetfact.html) provide mean radii, rotation, tilt and orbital periods.
- [JPL satellite elements](https://ssd.jpl.nasa.gov/sats/elem/) and [satellite physical parameters](https://ssd.jpl.nasa.gov/sats/phys_par/) supply moon orbits and radii. Sidereal periods use the NASA fact sheets where they differ from anomalistic periods.
- [JPL satellite discoveries](https://ssd.jpl.nasa.gov/sats/discovery.html) lists recognized moons. See also the NASA profiles of [Jupiter’s moons](https://science.nasa.gov/jupiter/moons/) and [Saturn’s moons](https://science.nasa.gov/saturn/moons/).
- [NASA temperatures across our solar system](https://science.nasa.gov/solar-system/temperatures-across-our-solar-system/), [Titan](https://science.nasa.gov/saturn/moons/titan/facts/) and [Triton](https://science.nasa.gov/neptune/moons/triton/) supply temperatures.
- NASA Science profiles of the [Sun](https://science.nasa.gov/sun/facts/), [planets](https://science.nasa.gov/solar-system/planets/), [moons](https://science.nasa.gov/solar-system/moons/) and [dwarf planets](https://science.nasa.gov/dwarf-planets/) inform descriptions and atmospheric compositions.
- [Synchronous Rotation in the (136199) Eris–Dysnomia System](https://doi.org/10.3847/PSJ/acdd5f) gives the measured 15.771-day light curve used for Eris’s rotation.
