export interface SampleClaim {
  id: string;
  label: string;
  text: string;
}

export const SAMPLE_CLAIMS: SampleClaim[] = [
  {
    id: 'eiffel-rumor',
    label: 'Eiffel Tower demolition rumor',
    text: 'BREAKING: Paris city officials have secretly approved plans to permanently dismantle the Eiffel Tower in 2027 and replace it with a private luxury shopping plaza funded by foreign investors.',
  },
  {
    id: 'lemon-cure',
    label: 'Viral lemon-water claim',
    text: 'Doctors are hiding this simple cure: drinking hot water with fresh lemon juice on an empty stomach destroys 99% of cancer cells within two weeks without medication.',
  },
  {
    id: 'james-webb',
    label: 'James Webb Space Telescope',
    text: 'NASA’s James Webb Space Telescope launched in December 2021 and orbits the Sun near the second Sun-Earth Lagrange point (L2), roughly 1.5 million kilometers from Earth.',
  },
];
