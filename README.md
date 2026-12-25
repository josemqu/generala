<div align="center">

<img src="public/icon.svg" width="96" height="96" alt="Ícono de Generala: un dado amarillo" />

# Generala

**El tanteador para jugar a la generala con un solo teléfono en la mesa.**

Ustedes tiran los dados. La app suma los puntos, marca el turno y guarda la historia del grupo.

[**Abrir la app**](https://generala-x.vercel.app) · [Reportar un problema](https://github.com/josemqu/generala/issues) · [Cómo colaborar](#cómo-colaborar)

</div>

<table>
  <tr>
    <td><img src="docs/capturas/inicio.webp" width="200" alt="Pantalla de inicio con tres dados 3D y el formulario para agregar jugadores" /></td>
    <td><img src="docs/capturas/partida.webp" width="200" alt="Planilla de una partida entre tres jugadores, con el turno resaltado y el puntaje líder en amarillo" /></td>
    <td><img src="docs/capturas/partida-oscuro.webp" width="200" alt="La misma planilla en modo oscuro" /></td>
    <td><img src="docs/capturas/jugadores.webp" width="200" alt="Ranking de jugadores con victorias, puntos, promedio y mejor partida" /></td>
  </tr>
  <tr>
    <td align="center">Armá la mesa</td>
    <td align="center">Anotá</td>
    <td align="center">Modo oscuro</td>
    <td align="center">Mirá el ranking</td>
  </tr>
</table>

## Por qué existe

En papel hay que sumar a mano, y la planilla se pierde al terminar la noche. Generala reemplaza el papel, no los dados: el teléfono pasa de mano en mano, cada jugada se anota con pocos toques y el resultado queda guardado.

## Qué hace

- **Anota sin teclado.** Tocás un casillero y elegís entre los puntajes posibles de esa jugada.
- **Lleva el turno y los totales.** Resalta a quién le toca y quién va ganando.
- **Evita errores.** Pide confirmación antes de reemplazar un puntaje ya anotado.
- **Recuerda al grupo.** Los jugadores habituales se suman con un toque, y el orden de la mesa se cambia arrastrando.
- **Guarda el historial.** Cada partida terminada conserva su planilla completa.
- **Arma el ranking.** Victorias, puntos, promedio, mejor partida y generalas de cada jugador.
- **Se instala y funciona sin conexión** después de la primera visita.
- **Cuida la accesibilidad.** Modo claro y oscuro, uso con teclado y respeto por la preferencia de movimiento reducido.

## Cómo se usa

1. Abrí [generala-x.vercel.app](https://generala-x.vercel.app) y agregá de 2 a 8 jugadores.
2. Tocá **¡A jugar!** y tiren los dados de verdad.
3. En cada turno, tocá el casillero de la jugada y elegí el puntaje.
4. Con la planilla completa, tocá **Finalizar** para guardar el resultado.

Para instalarla, elegí **Agregar a pantalla de inicio** en el menú de Chrome (Android) o en el menú Compartir de Safari (iPhone).

## Puntajes

La app usa las reglas argentinas tradicionales. Una jugada es *servida* cuando sale en el primer tiro.

| Jugada | Armada | Servida |
| --- | ---: | ---: |
| 1 al 6 | Suma de los dados de ese número | — |
| Escalera | 20 | 25 |
| Full | 30 | 35 |
| Póker | 40 | 45 |
| Generala | 50 | — |
| Doble generala | 100 | — |

Cualquier jugada se puede tachar y vale 0. La doble generala solo se puede anotar si ya anotaste una generala.

## Tus datos

No hay cuentas ni servidor propio que reciba tus partidas. Los jugadores, los puntajes y el historial se guardan en el navegador de tu dispositivo.

Por eso, los datos no se sincronizan entre teléfonos. Si borrás los datos del navegador, también se borra el historial.

## Desarrollo

Necesitás Node.js 20.19 o posterior de la rama 20, o 22.12 en adelante.

```bash
git clone https://github.com/josemqu/generala.git
cd generala
npm install
npm run dev
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run preview` | Sirve la versión de producción en tu máquina |

La app está hecha con JavaScript, sin framework de interfaz, y [Vite](https://vite.dev). Usa [Three.js](https://threejs.org) para los dados del inicio, [canvas-confetti](https://github.com/catdad/canvas-confetti) para el festejo y [Fredoka](https://fontsource.org/fonts/fredoka) como tipografía.

```text
src/app.js       Estado, pantallas y reglas de puntaje
src/dice3d.js    Dados 3D del inicio
src/styles.css   Estilos y temas
public/          Íconos, manifiesto y service worker
PRODUCT.md       Para quién es la app y qué principios sigue
DESIGN.md        Colores, tipografía y componentes
```

## Cómo colaborar

Las ideas, los errores y los pull requests son bienvenidos.

- **¿Encontraste un error?** Abrí un [issue](https://github.com/josemqu/generala/issues) con los pasos para repetirlo, tu teléfono y tu navegador.
- **¿Querés cambiar algo grande?** Contalo primero en un issue.
- **¿Vas a mandar código?** Leé [PRODUCT.md](PRODUCT.md) y [DESIGN.md](DESIGN.md), probá el cambio en pantalla de celular y verificá que `npm run build` termine bien.

## Licencia

Generala es software libre bajo la licencia [MIT](LICENSE). Podés usarla, cambiarla y compartirla si conservás el aviso de autor.

## Autor

Hecho por [jm.quintana](https://jmquintana.vercel.app/es/).
