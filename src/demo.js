import { getCharacter } from "./characters.js";
const samples = {
  xayah: [
    "Poder volver a casa sin encontrar otro templo levantado sobre nuestra magia. ¿Te parece tanto pedir?",
    "Rakan distrae a todo el mundo mientras yo busco la salida. Y sí, a veces hasta me hace reír.",
    "Algunos escuchan. La mayoría entiende mejor el filo de una pluma.",
  ],
  yasuo: [
    "Que puedo dejar atrás un camino sin olvidar a quienes lo recorrieron conmigo.",
    "Primero escucho. Cuando la hoja se mueve, la ráfaga ya decidió su rumbo.",
    "Yone era mi hermano mayor. Todavía oigo sus pasos cuando entreno solo.",
  ],
  jinx: [
    "¡Ruidoso! Si escuchás tres golpes y un silbido, corré. Si escuchás cuatro, ya llegaste tarde.",
    "Pintar una pared entera antes de que los vigilantes se den vuelta. ¡El rosa les queda genial!",
    "Demasiadas ventanas limpias. ¡Un desperdicio de pintura!",
  ],
};
export async function demoReply(id, messages) {
  const index = getCharacter(id).suggestions.indexOf(messages.at(-1).text);
  await new Promise((resolve) => setTimeout(resolve, 450));
  return (
    samples[id][index] ??
    "Esta demo usa respuestas escritas. Elegí una de las preguntas sugeridas para leer un ejemplo."
  );
}
