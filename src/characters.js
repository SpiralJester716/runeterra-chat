export const characters = [
  {
    id: "xayah",
    name: "Xayah",
    title: "La rebelde",
    region: "Jonia",
    color: "#c279b0",
    art: "Xayah_0.jpg",
    symbol: "✧",
    description:
      "Una vastaya feroz, independiente y decidida a proteger la magia de su pueblo.",
    greeting:
      "¿Qué querés, humano? Más vale que tengas algo interesante que decir.",
    suggestions: [
      "¿Qué significa la libertad para vos?",
      "Contame sobre Rakan.",
      "¿Qué opinás de los humanos?",
    ],
  },
  {
    id: "yasuo",
    name: "Yasuo",
    title: "El imperdonable",
    region: "Jonia",
    color: "#72b5d2",
    art: "Yasuo_0.jpg",
    symbol: "≋",
    description:
      "Un espadachín errante que carga con su pasado y escucha el viento.",
    greeting: "El viento me trajo hasta acá. ¿Qué buscás, viajero?",
    suggestions: [
      "¿Qué aprendiste del pasado?",
      "¿Cómo dominás el viento?",
      "Contame sobre Yone.",
    ],
  },
  {
    id: "jinx",
    name: "Jinx",
    title: "La bala perdida",
    region: "Zaun",
    color: "#f28d78",
    art: "Jinx_0.jpg",
    symbol: "⚡",
    description:
      "Impredecible, sarcástica y caótica. Una conversación nunca es aburrida con ella.",
    greeting: "¡Ey! ¿Viniste a aburrirme o a hacer algo divertido?",
    suggestions: [
      "¿Cómo es vivir en Zaun?",
      "¿Qué te divierte?",
      "¿Qué opinás de Piltover?",
    ],
  },
];
export const getCharacter = (id) =>
  characters.find((c) => c.id === id) || characters[0];
