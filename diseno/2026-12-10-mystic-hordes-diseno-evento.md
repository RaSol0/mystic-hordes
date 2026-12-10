# MYSTIC HORDES — Documento de diseño

> Contexto: competencia **Supabase Builder Day** (hoy, 90 minutos en total, ya empezó). Prioridad absoluta: **que funcione y esté online** antes que pulir.

## 1. Objetivo y pitch
**Mystic Hordes** es un survivors-like (te mueves y el ataque es automático) para web y celular. Dos héroes históricos, **Lautaro** (toqui mapuche, 🇨🇱 Chile) y **Guaicaipuro** (cacique, 🇻🇪 Venezuela), sobreviven a **hordas de criaturas del folclor** de ambos países. Cada partida suma puntos a tu país en un **marcador en vivo: Chile vs Venezuela**.

Tono: épico y respetuoso. Los héroes son héroes, no caricaturas. Nada de política. Los enemigos son criaturas míticas, nunca personas ni pueblos.

## 2. Bucle de juego
1. Te mueves y el héroe ataca solo.
2. Los enemigos mueren y sueltan **gemas de XP**. Las recoges al acercarte.
3. Al subir de nivel, el juego se pausa y eliges **1 de 3 mejoras** al azar.
4. La horda crece cada 30 s. Aparece un mini jefe en el 1:30 y el jefe final en el 2:30.
5. Al morir o al vencer al jefe final, se muestra el puntaje, se guarda en Supabase y se suma a tu país.
6. Botón «Otra vez».

**Puntaje** = enemigos eliminados × 10 + segundos sobrevividos × 5 + 1000 si vences al jefe final.

## 3. Controles
- **Celular:** joystick virtual. Tocas en cualquier parte de la mitad inferior y arrastras. Al soltar, se oculta.
- **PC:** WASD o las flechas.
- Las mejoras se eligen tocando o haciendo clic en una de las 3 tarjetas.

## 4. Héroes (el jugador elige)
| Héroe | País | Arma inicial | Vida | Velocidad |
|---|---|---|---|---|
| **Lautaro** | Chile | **Boleadoras** que giran alrededor del héroe (orbitales, golpean al contacto) | 120 | media |
| **Guaicaipuro** | Venezuela | **Flechas** automáticas al enemigo más cercano, cada 0,6 s | 100 | algo más rápido |

El país del héroe elegido es el país al que suma el puntaje.

**Mejoras (comunes a los dos):**
- +20% daño
- +15% velocidad de movimiento
- +1 proyectil (más flechas o más boleadoras)
- −15% de tiempo entre ataques
- +25 de vida máxima y curación total
- +40% de radio de recogida de gemas

## 5. Enemigos: la horda
Los enemigos se definen **en una tabla de datos** (un array de configuraciones), no como clases separadas. Todos persiguen al jugador salvo que se indique otra cosa.

| Tipo | Origen | Vida | Velocidad | Tamaño | Comportamiento |
|---|---|---|---|---|---|
| Chonchón (cabeza voladora) | CL | 1 (muy baja) | media | chico | Sale en enjambres grandes |
| Trauco | CL | alta | lenta | mediano | Aparece en bloques que encierran al jugador |
| Imbunche | CL | media | media | mediano | Aparece en filas desde un borde |
| Silbón | VE | baja | muy rápida | flaco y alto | Persigue directo |
| Sayona | VE | media | media; acelera ×2 a menos de 150 px | mediano | Persigue |
| Bola de Fuego | VE | media | rápida | chico, brillante | Cruza la pantalla **en línea recta** (no persigue) |
| **Llorona** (mini jefe, 1:30) | — | muy alta | lenta | grande | Llega con 10 escoltas |
| **Caleuche** (jefe final, 2:30) | — | enorme | lenta | muy grande (barco fantasma) | Barra de vida arriba. Si lo vences, ganas |

**Oleadas (partida de unos 3 min):**
- 0:00–0:45: Chonchón y Trauco
- 0:45–1:30: se suman Silbón e Imbunche, con el doble de enemigos
- 1:30: mini jefe Llorona
- 1:30–2:30: se suman Sayona y Bola de Fuego
- 2:30: jefe final Caleuche
- Cada 30 s: +30% en la frecuencia de aparición y +15% de vida a los enemigos.
- **Máximo unos 300 enemigos vivos** (usar pools de objetos) para que el celular no se trabe.

## 6. Pantallas y flujo
1. **Inicio:**
   - Título grande «MYSTIC HORDES».
   - **Marcador en vivo 🇨🇱 Chile vs 🇻🇪 Venezuela**: suma de puntos por país, con una barra que se actualiza en tiempo real.
   - Campo de apodo y botón «Jugar».
2. **Elegir héroe:** dos tarjetas grandes, una por héroe, con su bandera y una línea de descripción.
3. **Partida:** HUD con vida, barra de XP y nivel, tiempo, kills y puntaje.
4. **Mejora:** pausa con 3 tarjetas.
5. **Fin:** «Caíste» o «¡Venciste al Caleuche!», tu puntaje, los puntos que sumaste a tu país, el **Top 10** y el botón «Otra vez».

Textos del juego en español (el título va en inglés).

## 7. Arte y sonido
- **Rápido primero:** formas simples o **emojis grandes** como sprites, con colores fuertes y contorno. Cada enemigo se distingue por color y tamaño.
- Fondo oscuro, tipo noche de bosque o llanura, con una textura simple que se repite.
- Feedback de golpe: los enemigos parpadean en blanco y muestran números de daño pequeños. La cámara tiembla un poco al recibir daño.
- Sonido: opcional, solo si sobra tiempo (efectos simples con WebAudio).
- Pantalla vertical y horizontal: el juego se adapta (Phaser Scale FIT o RESIZE).

## 8. Supabase (3 funciones)
1. **Auth:** inicio de sesión **anónimo** (`signInAnonymously`). El usuario no se registra, solo escribe un apodo.
2. **Database:** tabla `scores` (`id`, `user_id`, `nickname`, `hero`, `country` ('CL'|'VE'), `score`, `kills`, `seconds`, `won` boolean, `created_at`), con RLS:
   - Leer: público.
   - Insertar: solo usuarios autenticados, con `user_id = auth.uid()`.
3. **Realtime:** el marcador de la pantalla de inicio se suscribe a los INSERT de `scores` y suma en vivo los puntos por país.
   - Al cargar, el total se calcula con una consulta o vista `country_totals`.

## 9. Criterios de aceptación
- [ ] Se juega completo en el **celular** (joystick) y en el **PC** (teclado).
- [ ] Se pueden elegir los 2 héroes, y cada uno tiene un arma distinta que funciona.
- [ ] Aparecen los 6 tipos de enemigos según las oleadas, y la horda crece.
- [ ] Aparecen la Llorona en el 1:30 y el Caleuche en el 2:30.
- [ ] Las gemas suben de nivel y las mejoras se aplican.
- [ ] Al terminar, el puntaje se guarda en Supabase con auth anónimo.
- [ ] El marcador Chile vs Venezuela se actualiza **en vivo** al abrir el juego en dos pestañas.
- [ ] Se muestra el Top 10.
- [ ] Está publicado en una **URL pública de Vercel**.
- [ ] Hay un repo **público** en GitHub con **muchos commits**.
- [ ] Va fluido con unos 300 enemigos en el celular.

## 10. Fuera de alcance
Multijugador, tiendas, desbloqueos persistentes, más de 2 héroes, varios mapas, música compuesta y arte detallado (salvo que sobre tiempo al final).

---

## Prompt para Claude Code

Estamos en una competencia con el reloj corriendo (quedan unos 80 minutos). Construye **Mystic Hordes** según este documento, en esta carpeta (proyecto nuevo y vacío, creado hoy). Prioriza que funcione y esté online.

**Reglas de trabajo (obligatorias):**
- Haz **commit y push después de CADA paso o función que funcione**, con mensajes claros. Muchos commits pequeños: el evento penaliza los proyectos con pocos commits.
- Si algo se complica más de unos minutos, simplifícalo y sigue.
- Stack: **Vite + Phaser 3 + @supabase/supabase-js**, en JavaScript. Deploy en **Vercel**.

**Orden:**
1. **Setup (5 min):** proyecto Vite + Phaser. Crea el **repo PÚBLICO en GitHub** (`gh repo create mystic-hordes --public --source=. --push`). Si `gh` no está autenticado, pídeselo a JoJo. Primer commit y push.
2. **Núcleo jugable (25 min):**
   - Héroe que se mueve con teclado y joystick táctil.
   - Las dos armas.
   - Tabla de datos de los 6 enemigos con oleadas y pools de objetos (máx. 300).
   - Gemas, XP y subida de nivel con 3 mejoras.
   - Vida y muerte. HUD.
   - Commits en cada hito.
3. **Deploy temprano (5 min):** publícalo ya en Vercel (`vercel --prod`; si hace falta login, pídeselo a JoJo) y pásale la URL. Los siguientes pasos vuelven a desplegar.
4. **Supabase (15 min):**
   - Pídele a JoJo `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. Guárdalas en `.env` (agrégalo a `.gitignore`) y como variables de entorno en Vercel.
   - Entrégale a JoJo el **SQL listo para pegar** en el SQL Editor: tabla `scores`, RLS, vista `country_totals` y `alter publication supabase_realtime add table scores;`.
   - Recuérdale **activar Anonymous Sign-ins** en Authentication.
   - Implementa: auth anónimo, guardar el puntaje al terminar, Top 10, y el marcador CL vs VE con totales iniciales + Realtime.
5. **Pantallas (10 min):** inicio con marcador, elección de héroe, pausa de mejora, fin con Top 10 y «Otra vez».
6. **Jefes (5 min):** Llorona en el 1:30 y Caleuche en el 2:30, con barra de vida.
7. **Pulido si sobra tiempo:**
   - Feedback de golpes y la cámara que tiembla.
   - Un **favicon/ícono** y un `<title>` «Mystic Hordes: Chile vs Venezuela» (salen en el video de entrega).
   - Sonidos simples.

Al terminar, deja un README corto (qué es, cómo se juega, las funciones de Supabase que usa) y verifica los criterios de aceptación de la sección 9. Último commit y push.
