/**
 * Tappa design tokens.
 *
 * Layout: "C / Bilet koçanı". Palette: P19 (grey blue ground, navy, coral,
 * butter yellow). Palette may change later, so every colour in the app must
 * come from here, never a raw hex in a component.
 */

export const palette = {
  ground: '#D6E0E8', // app background, grey blue
  paper: '#FFFDF6', // ticket and coupon paper
  ink: '#1E1A1C', // text, rules, perforations
  inkSoft: '#5A5346', // secondary labels on paper
  navy: '#1F4E79', // primary accent, Erkin
  navyFaded: '#6F8BAA', // past time blocks
  coral: '#C8432F', // action, Ezgi
  coralDeep: '#B5341F', // coral text on paper (passes 4.5:1)
  butter: '#F2D56B', // highlight surfaces, ticket headers
  lemon: '#F2E635', // mascot only
  olive: '#66722A', // mascot leaf only
  white: '#FFFFFF',
} as const;

/**
 * The Google map, toned down so our pins and route lines are the loudest
 * thing on it. Same family as the ground colour.
 */
export const mapColors = {
  land: '#E4EAEE',
  park: '#CFDCC6',
  water: '#AFC6D8',
  road: '#FFFFFF',
  roadEdge: '#C9D3DA',
  label: '#5A5346',
  labelHalo: '#F3F6F8',
  transit: '#8FA3B5',
} as const;

/** Each traveller writes, scribbles and marks in their own colour. */
export const people = {
  erkin: { name: 'Erkin', color: palette.navy },
  ezgi: { name: 'Ezgi', color: palette.coral },
} as const;

export type PersonId = keyof typeof people;

export const fonts = {
  /** Big Shoulders Display: tickets, times, headings. Always uppercase. */
  display: 'BigShouldersDisplay_900Black',
  displayBold: 'BigShouldersDisplay_700Bold',
  /** Barlow: body and UI text. */
  body: 'Barlow_500Medium',
  bodySemi: 'Barlow_600SemiBold',
  bodyBold: 'Barlow_700Bold',
  /** Mali: handwritten notes, in the writer's colour. */
  hand: 'Mali_600SemiBold',
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  coupon: 4,
  ticket: 6,
  button: 8,
} as const;

/** Rules and perforations. */
export const line = {
  width: 2,
  /** Diameter of the half-circle notches cut into a ticket at its perforation. */
  notch: 18,
} as const;

/** Minimum touch target, from the design rules. */
export const touch = 44;
