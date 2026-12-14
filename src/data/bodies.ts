export interface Body {
  id: string
  name: string
  type: string
  parent: string | null
  diameter: number
  distance: number
  period: number
  rotation: number
  tilt: number
  eccentricity: number
  inclination: number
  node: number
  argument: number
  anomaly: number
  temperature: string
  atmosphere: string
  fact: string
  moons?: number
}

export const AU = 149_597_870.7

function planetOrbit(
  axisAU: number, eccentricity: number, inclination: number, longitude: number,
  perihelion: number, node: number, period: number,
) {
  return {
    parent: 'sun', distance: axisAU * AU, eccentricity, inclination, node,
    argument: perihelion - node, anomaly: longitude - perihelion, period,
  }
}

function dwarfOrbit(
  axisAU: number, eccentricity: number, inclination: number, node: number,
  argument: number, meanAnomaly: number, period: number, epoch = 2461200.5,
) {
  return {
    type: 'Dwarf planet', parent: 'sun', distance: axisAU * AU,
    eccentricity, inclination, node, argument, period,
    anomaly: (meanAnomaly - 360 * (epoch - 2451545) / period) % 360,
  }
}

function moon(
  name: string, parent: string, diameter: number, distance: number, period: number,
  eccentricity: number, argument: number, anomaly: number, inclination: number, node: number,
  fact: string, atmosphere = 'No substantial atmosphere', temperature = '—',
): Body {
  return {
    id: name.toLowerCase(), type: 'Moon', name, parent, diameter, distance, period,
    eccentricity, argument, anomaly, inclination, node, tilt: 0,
    rotation: period * (inclination > 90 ? -24 : 24), fact, atmosphere, temperature,
  }
}

export const bodies: Body[] = [
  {
    id: 'sun', name: 'Sun', type: 'G-type star', parent: null,
    diameter: 1391400, rotation: 600, tilt: 7.25, distance: 0, period: 0,
    eccentricity: 0, inclination: 0, node: 0, argument: 0, anomaly: 0,
    temperature: '5,500 °C', atmosphere: 'Hydrogen, helium',
    fact: 'The Sun spins fastest at its equator. A rotation near the poles takes about ten days longer.',
  },
  {
    id: 'mercury', name: 'Mercury', type: 'Terrestrial planet',
    diameter: 4879, rotation: 1407.51, tilt: 0.034, moons: 0,
    ...planetOrbit(0.38709927, 0.20563593, 7.00498, 252.25032, 77.4578, 48.33077, 87.969),
    temperature: '167 °C', atmosphere: 'Oxygen, sodium, hydrogen (exosphere)',
    fact: 'Mercury turns three times on its axis in the time it takes to orbit the Sun twice.',
  },
  {
    id: 'venus', name: 'Venus', type: 'Terrestrial planet',
    diameter: 12104, rotation: -5832.43, tilt: -2.64, moons: 0,
    ...planetOrbit(0.72333566, 0.00677672, 3.39468, 181.9791, 131.60247, 76.67984, 224.701),
    temperature: '464 °C', atmosphere: 'Carbon dioxide, nitrogen',
    fact: 'Venus spins backward so slowly that one rotation takes longer than a year on Venus.',
  },
  {
    id: 'earth', name: 'Earth', type: 'Terrestrial planet',
    diameter: 12742, rotation: 23.93447, tilt: 23.44, moons: 1,
    ...planetOrbit(1.00000261, 0.01671123, -0.000015, 100.46457, 102.93768, 0, 365.25636),
    temperature: '15 °C', atmosphere: 'Nitrogen, oxygen, argon',
    fact: 'Oceans cover about 71% of Earth’s surface. Their currents carry heat from the equator toward the poles.',
  },
  {
    id: 'mars', name: 'Mars', type: 'Terrestrial planet',
    diameter: 6779, rotation: 24.62296, tilt: 25.19, moons: 2,
    ...planetOrbit(1.52371034, 0.0933941, 1.84969, -4.55343, -23.94363, 49.55954, 686.98),
    temperature: '−65 °C', atmosphere: 'Carbon dioxide, nitrogen, argon',
    fact: 'Dust storms on Mars can grow until they hide nearly the entire surface from orbit.',
  },
  {
    id: 'jupiter', name: 'Jupiter', type: 'Gas giant',
    diameter: 139822, rotation: 9.92496, tilt: 3.13, moons: 115,
    ...planetOrbit(5.202887, 0.04838624, 1.3044, 34.39644, 14.72848, 100.47391, 4332.59),
    temperature: '−110 °C', atmosphere: 'Hydrogen, helium',
    fact: 'Jupiter’s Great Red Spot is a storm wider than Earth. Astronomers have tracked it for more than a century.',
  },
  {
    id: 'saturn', name: 'Saturn', type: 'Gas giant',
    diameter: 116464, rotation: 10.65624, tilt: 26.73, moons: 293,
    ...planetOrbit(9.53667594, 0.05386179, 2.48599, 49.95424, 92.59888, 113.66242, 10755.7),
    temperature: '−140 °C', atmosphere: 'Hydrogen, helium',
    fact: 'Saturn’s rings are mostly water ice. Individual pieces range from tiny grains to mountain-sized chunks.',
  },
  {
    id: 'uranus', name: 'Uranus', type: 'Ice giant',
    diameter: 50724, rotation: -17.23992, tilt: -82.23, moons: 29,
    ...planetOrbit(19.18916464, 0.04725744, 0.77264, 313.2381, 170.95428, 74.01693, 30685.4),
    temperature: '−195 °C', atmosphere: 'Hydrogen, helium, methane',
    fact: 'Uranus spins nearly on its side. Each pole can spend about 42 Earth years in continuous sunlight.',
  },
  {
    id: 'neptune', name: 'Neptune', type: 'Ice giant',
    diameter: 49244, rotation: 16.11, tilt: 28.32, moons: 16,
    ...planetOrbit(30.06992276, 0.00859048, 1.77004, -55.12003, 44.96476, 131.78423, 60189.018),
    temperature: '−200 °C', atmosphere: 'Hydrogen, helium, methane',
    fact: 'Winds on Neptune can sweep clouds through its atmosphere at more than 2,000 kilometers per hour.',
  },
  {
    id: 'pluto', name: 'Pluto', diameter: 2377, rotation: -153.293, tilt: -57.47, moons: 5,
    ...dwarfOrbit(39.588629, 0.251838, 17.14771, 110.29238, 113.709, 38.68366, 90981.72, 2457588.5),
    temperature: '−225 °C', atmosphere: 'Nitrogen, methane, carbon monoxide',
    fact: 'The western half of Pluto’s heart-shaped region is a vast plain of nitrogen ice called Sputnik Planitia.',
  },
  {
    id: 'ceres', name: 'Ceres', diameter: 939, rotation: 9.074, tilt: 4, moons: 0,
    ...dwarfOrbit(2.765553, 0.079692, 10.58803, 80.24863, 73.29422, 274.41935, 1679.85312),
    temperature: '—', atmosphere: 'Trace water vapor',
    fact: 'Bright patches inside Occator crater are deposits of salts left behind as briny water escaped.',
  },
  {
    id: 'haumea', name: 'Haumea', diameter: 1430, rotation: 3.9144, tilt: 0, moons: 2,
    ...dwarfOrbit(43.06029, 0.194443, 28.20847, 121.78606, 240.69055, 223.21041, 103208.12),
    temperature: '—', atmosphere: 'Poorly constrained',
    fact: 'Haumea’s rapid spin stretches it into an elongated shape. It also has a ring and two known moons.',
  },
  {
    id: 'makemake', name: 'Makemake', diameter: 1428, rotation: 22.49, tilt: 0, moons: 1,
    ...dwarfOrbit(45.570933, 0.158889, 29.02786, 79.29483, 297.09227, 169.938, 112364.81),
    temperature: '—', atmosphere: 'No substantial atmosphere detected',
    fact: 'The Hubble Space Telescope revealed a faint moon circling Makemake, nicknamed MK 2.',
  },
  {
    id: 'eris', name: 'Eris', diameter: 2400, rotation: 378.504, tilt: 0, moons: 1,
    ...dwarfOrbit(67.933947, 0.438239, 43.92583, 36.00477, 150.79492, 211.77443, 204516.66),
    temperature: '—', atmosphere: 'Possibly seasonal',
    fact: 'By tracking its moon Dysnomia, astronomers found that Eris has more mass than Pluto.',
  },
  moon('Moon', 'earth', 3475, 384400, 27.32166, 0.0554, 318.15, 135.27, 5.16, 125.08,
    'The Moon rotates once per orbit, keeping nearly the same hemisphere facing Earth.', 'Helium, neon, argon (exosphere)'),
  moon('Phobos', 'mars', 22.16, 9375, 0.31891, 0.015, 216.3, 189.7, 1.1, 169.2,
    'Phobos circles Mars faster than Mars spins. From the surface, it rises in the west.'),
  moon('Deimos', 'mars', 12.4, 23457, 1.26244, 0, 0, 205, 1.8, 54.3,
    'Loose debris partly fills the craters on Deimos, giving it a smoother appearance than Phobos.'),
  moon('Io', 'jupiter', 3643, 421800, 1.76914, 0.004, 49.1, 330.9, 0, 0,
    'Tidal forces flex Io as it orbits Jupiter, generating heat that powers hundreds of volcanoes.', 'Thin sulfur dioxide'),
  moon('Europa', 'jupiter', 3122, 671100, 3.55118, 0.009, 45, 345.4, 0.5, 184,
    'Evidence from Galileo suggests a saltwater ocean lies beneath Europa’s fractured ice shell.', 'Tenuous oxygen'),
  moon('Ganymede', 'jupiter', 5262, 1070400, 7.15455, 0.001, 198.3, 324.8, 0.2, 58.5,
    'Ganymede is the largest moon in the Solar System and generates its own magnetic field.', 'Tenuous oxygen'),
  moon('Callisto', 'jupiter', 4821, 1882700, 16.689, 0.007, 43.8, 87.4, 0.3, 309.1,
    'Concentric ridges surround Valhalla, an enormous impact basin on Callisto.', 'Tenuous carbon dioxide'),
  moon('Mimas', 'saturn', 396, 186000, 0.94242, 0.02, 160.4, 275.3, 1.6, 66.2,
    'Herschel crater spans roughly a third of the diameter of Mimas.'),
  moon('Enceladus', 'saturn', 504, 238400, 1.37022, 0.005, 119.5, 57, 0, 0,
    'Jets from fractures near the south pole of Enceladus feed Saturn’s diffuse E ring.', 'Water vapor plumes'),
  moon('Tethys', 'saturn', 1062, 295000, 1.8878, 0.001, 335.3, 0, 1.1, 273,
    'Ithaca Chasma, an immense valley, cuts across much of the surface of Tethys.'),
  moon('Dione', 'saturn', 1123, 377700, 2.73692, 0.002, 116, 212, 0, 0,
    'Cassini revealed that many bright streaks on Dione are cliffs of exposed ice.', 'Trace oxygen'),
  moon('Rhea', 'saturn', 1527, 527200, 4.5175, 0.001, 44.3, 31.5, 0.3, 133.7,
    'Cassini detected oxygen and carbon dioxide in the extremely thin exosphere around Rhea.', 'Trace oxygen and carbon dioxide'),
  moon('Titan', 'saturn', 5150, 1221900, 15.94545, 0.029, 78.3, 11.7, 0.3, 78.6,
    'Liquid methane and ethane collect in lakes and seas near Titan’s poles.', 'Nitrogen, methane', '−179 °C'),
  moon('Iapetus', 'saturn', 1469, 3561700, 79.331, 0.028, 254.5, 74.8, 7.6, 86.5,
    'The leading hemisphere of Iapetus is much darker than the trailing hemisphere.'),
  moon('Miranda', 'uranus', 472, 129846, 1.41348, 0.001, 154.8, 73, 4.4, 100.9,
    'The surface of Miranda is a patchwork of ridges, deep canyons and older cratered terrain.'),
  moon('Ariel', 'uranus', 1158, 190929, 2.52038, 0.001, 9.6, 193.5, 0, 0,
    'Long valleys and smooth plains on Ariel suggest that parts of its surface have been renewed.'),
  moon('Umbriel', 'uranus', 1169, 265986, 4.14418, 0.004, 183.4, 253, 0.1, 174.8,
    'Umbriel reflects less sunlight than any of the other four major moons of Uranus.'),
  moon('Titania', 'uranus', 1578, 436298, 8.70587, 0.002, 184, 68.1, 0.1, 29.5,
    'Titania is the largest moon of Uranus. Deep fault valleys cut across its surface.'),
  moon('Oberon', 'uranus', 1523, 583511, 13.46324, 0.002, 132.2, 143.6, 0.1, 76.8,
    'Oberon orbits farthest from Uranus among its five major moons.'),
  moon('Proteus', 'neptune', 416, 117700, 1.122315, 0.001, 357.2, 297.4, 0.6, 355.5,
    'Voyager 2 discovered the dark, irregular moon Proteus during its flyby of Neptune.'),
  moon('Triton', 'neptune', 2705, 354800, 5.87685, 0, 0, 63, 157.3, 177.7,
    'Triton travels against Neptune’s rotation, a clue that Neptune may have captured it.', 'Thin nitrogen', '−235 °C'),
  moon('Charon', 'pluto', 1212, 19600, 6.38722, 0, 0, 304.1, 0, 0,
    'Pluto and Charon always present the same faces to each other.'),
]

export const byId: Record<string, Body> = Object.fromEntries(bodies.map(body => [body.id, body]))
