export type ServiceId =
  | 'consulting'
  | 'hvac'
  | 'renewables'
  | 'monitoring'
  | 'automation'
  | 'compliance';

export type Service = {
  id: ServiceId;
  title: string;
  short: string;
  description: string;
  benefits: string[];
  curve: string;
};

export const services: Service[] = [
  {
    id: 'consulting',
    title: 'Energy efficiency consulting',
    short: 'Find out where energy is wasted and what to fix first.',
    description:
      'We assess how your site uses energy, then give you a strategy to reduce consumption and improve how your systems perform.',
    benefits: ['Lower operating costs', 'More reliable systems', 'Progress on sustainability goals'],
    curve: 'The gap between what a site uses and what it needs',
  },
  {
    id: 'hvac',
    title: 'HVAC optimization',
    short: 'Keep people and processes comfortable with less power.',
    description:
      'We tune heating, ventilation and air conditioning so rooms and processes stay comfortable while the equipment uses less energy.',
    benefits: ['Better comfort', 'Energy savings', 'Longer equipment life'],
    curve: 'The afternoon cooling peak, reduced',
  },
  {
    id: 'renewables',
    title: 'Renewable energy integration',
    short: 'Add renewable sources without disrupting operations.',
    description:
      'We bring renewable sources into your existing supply, so part of your demand no longer comes from the grid.',
    benefits: ['Smaller carbon footprint', 'Less dependence on the grid', 'Access to government incentives'],
    curve: 'Daytime demand covered by solar',
  },
  {
    id: 'monitoring',
    title: 'Energy monitoring and analytics',
    short: 'See usage as it happens and catch problems early.',
    description:
      'Meters and analytics show your energy use in real time, so you can spot waste and check that improvements last.',
    benefits: ['Decisions based on data', 'Waste found early', 'Continuous improvement'],
    curve: 'Demand, read at regular intervals',
  },
  {
    id: 'automation',
    title: 'Industrial automation',
    short: 'Let controls run equipment only when it is needed.',
    description:
      'We put automation in place to streamline your processes, raise productivity and take repetitive switching out of human hands.',
    benefits: ['Higher productivity', 'Fewer errors', 'Room to scale'],
    curve: 'Equipment stepping on and off with the schedule',
  },
  {
    id: 'compliance',
    title: 'Compliance and certification',
    short: 'Meet energy regulations and get certified.',
    description:
      'We help you meet regulatory requirements, prepare for Thailand’s Climate Change Act and obtain the energy certifications you need.',
    benefits: ['Regulatory compliance', 'Credibility with customers', 'Lower risk'],
    curve: 'Demand kept under a limit',
  },
];
