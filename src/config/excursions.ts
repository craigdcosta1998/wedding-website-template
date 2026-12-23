// ABOUTME: Editable Florence recommendations and their local media identifiers.
export interface Excursion {
  id: string;
  title: string;
  description: string;
  tip?: string;
  additionalDescription?: string;
  relatedLinks?: readonly { url: string; label: string }[];
  link?: { url: string; label: string };
  photos: readonly { id: string; alt: string; leaf?: boolean }[];
  video?: { id: string; label: string };
}

export const EXCURSIONS: readonly Excursion[] = [
  {
    id: 'duomo',
    title: 'The Duomo complex',
    description: 'Begin in Piazza del Duomo, where the cathedral, Baptistery and bell tower frame one of Florence’s most recognisable squares.',
    tip: 'Pictured: Giotto’s Bell Tower view - an alternative to the dome climb. I (Craig) think it’s better because you get a view of the dome itself.',
    link: { url: 'https://duomo.firenze.it/en/visit/plan-your-visit', label: 'Plan a Duomo visit' },
    photos: [{ id: 'excursion-duomo', alt: 'The Duomo complex and Giotto’s Bell Tower in Florence' }],
  },
  {
    id: 'museums',
    title: 'Museums',
    description: 'Renaissance art and history always make for an interesting visit.',
    tip: 'Pictured: Michelangelo’s marble David at the Accademia Gallery.',
    link: { url: 'https://www.galleriaaccademiafirenze.it/en/visit/', label: 'Visit the Accademia Gallery' },
    photos: [{ id: 'excursion-accademia', alt: 'Michelangelo’s marble David at the Accademia Gallery', leaf: true }],
  },
  {
    id: 'food',
    title: 'Food',
    description: 'We think Florence had the best food across the four cities we’ve visited in Italy. We think you’ll agree as well. Porchetta sandwiches, pasta, Florentine steak, cheese, wine, gelato — what’s not to love?',
    additionalDescription: 'If you love the food enough, you can also book a group class to learn how to make it.',
    relatedLinks: [
      { url: 'https://www.chefactory.it/en/market-tour/', label: 'Chefactory market tour and cooking class' },
      { url: 'https://www.alfredocookingclass.com/en/', label: 'Alfredo pasta cooking classes' },
    ],
    tip: 'Special mention to La Buchetta for the most amazing food (make a reso), although we may have been influenced by the Long Island Iced Teas (very Italian) we consumed right before our reservation.',
    photos: [
      { id: 'excursion-buchetta-talia', alt: 'Talia at La Buchetta' },
      { id: 'excursion-buchetta-hand', alt: 'A moment at La Buchetta' },
      { id: 'excursion-pasta-making', alt: 'Talia and Craig making fresh pasta in Florence' },
    ],
  },
  {
    id: 'oltrarno',
    title: 'Neighbourhood walks',
    description: 'Cross Ponte Vecchio into the artisan neighbourhood south of the Arno. Explore the streets around Piazza Santo Spirito and the workshops of San Frediano.',
    tip: 'Make an unhurried afternoon of it, with a stop for coffee along the way.',
    photos: [{ id: 'excursion-santo-spirito', alt: 'Piazza Santo Spirito in Oltrarno' }],
  },
  {
    id: 'michelangelo',
    title: 'Piazzale Michelangelo',
    description: 'Head uphill to the terrace overlooking Florence, with the rooftops, river and dome spread out before you. Take some wine and cheese. Don\'t forget the opener like Craig did.',
    tip: 'Plan to catch sunset if time allows. The uphill walk is a bit of a glute burner, so plan accordingly!',
    additionalDescription: 'For a longer outing, stroll through the Rose Garden below the piazza or continue uphill to San Miniato al Monte.',
    relatedLinks: [
      { url: 'https://www.visittuscany.com/en/ideas/searching-for-sunsets-in-florence/', label: 'Florence sunset spots' },
      { url: 'https://www.destinationflorence.com/en/experiences-itineraries/itinerary-through-breathtaking-green-areas-and-panoramas', label: 'Garden and San Miniato walk' },
    ],
    photos: [{ id: 'excursion-sunset', alt: 'Florence at sunset from the overlook' }],
    video: { id: 'excursion-sunset-video', label: 'Sunset in Florence' },
  },
];