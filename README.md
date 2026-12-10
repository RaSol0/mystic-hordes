# Mystic Hordes

Survivors-like (te mueves, el ataque es automático) hecho con **Vite + Phaser 3 + Supabase**. Dos héroes históricos, **Galvarino** (Chile) y **Guaicaipuro** (Venezuela), sobreviven a hordas de criaturas del folclor de ambos países. Cada partida suma puntos a tu país en un marcador en vivo.

## Cómo se juega

- **PC:** muévete con WASD o las flechas.
- **Celular:** toca y arrastra en la mitad inferior de la pantalla (joystick virtual).
- El héroe ataca solo. Recoge las gemas que sueltan los enemigos para subir de nivel y elegir 1 de 3 mejoras.
- La horda crece con el tiempo. Mini jefe (La Llorona) en el 1:30, jefe final (El Caleuche) en el 2:30.
- Al morir o vencer al jefe final se guarda tu puntaje y se suma al marcador de tu país.

## Stack

- [Vite](https://vite.dev/) + JavaScript
- [Phaser 3](https://phaser.io/) (Arcade Physics, Scale.RESIZE)
- [`@supabase/supabase-js`](https://supabase.com/docs/reference/javascript)

## Supabase

El juego usa tres funciones de Supabase:

1. **Auth anónimo** (`signInAnonymously`): cada jugador obtiene una sesión sin registrarse, solo escribe un apodo.
2. **Database**: tabla `scores` con RLS (lectura pública, inserción solo del propio usuario autenticado) y la vista `country_totals` para el total acumulado por país. El esquema completo está en [`supabase/schema.sql`](./supabase/schema.sql).
3. **Realtime**: la pantalla de inicio se suscribe a los INSERT de `scores` y actualiza el marcador Chile vs Venezuela en vivo.

Si no hay credenciales de Supabase configuradas (`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`), el juego sigue funcionando en modo offline: no guarda puntajes ni muestra el Top 10, pero el resto del juego funciona igual.

## Desarrollo local

```bash
npm install
npm run dev
```

Crea un archivo `.env` con:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

## Build / deploy

```bash
npm run build
```

Pensado para desplegarse en Vercel (`vercel --prod`), con las mismas variables de entorno configuradas en el proyecto de Vercel.
