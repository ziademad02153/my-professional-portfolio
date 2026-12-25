# Ziad Emad Allam, Portfolio

Personal site of an AI software engineer and researcher. One continuous scroll through five real-time 3D scenes, built with Astro, TypeScript and hand-written WebGL shaders.

![Opening screen: a dotted portrait beside the name and the project list](docs/opening.webp)

## The scenes

| Scene        | What happens                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| **Portrait** | About 105,000 ink dots drawn in one call. They gather on load, part around the pointer, and shrink into a sticker. |
| **Vortex**   | Four projects ride an arc while ribbons, tubes and props take on the colours of the project in focus.              |
| **Storm**    | A cloudscape behind the skills, experience, CV and certificates. Text dissolves into it as liquid.                 |
| **Metal**    | Chrome tubes and spheres in front of a wall of letters. Spheres showing a project open it on click.                |
| **Sea**      | A wave simulation seen from below. It answers the pointer, and doubles as the menu background.                     |

| Projects                                                 | Certificates                                                 |
| -------------------------------------------------------- | ------------------------------------------------------------ |
| ![The project arc inside the vortex](docs/projects.webp) | ![Certificates taped over the storm](docs/certificates.webp) |

| Metal                                                 | Sea                                              |
| ----------------------------------------------------- | ------------------------------------------------ |
| ![Chrome tubes and a project sphere](docs/metal.webp) | ![The closing screen under water](docs/sea.webp) |

## Stack

- **[Astro](https://astro.build)** renders the page to static HTML. There is no UI framework at runtime.
- **[three.js](https://threejs.org)** and custom GLSL draw the scenes; the portrait uses plain WebGL.
- **TypeScript** in strict mode.
- **Inter Tight** and **Newsreader**, self-hosted through Fontsource.

## Getting started

Requires Node.js 22.12 or newer.

```bash
git clone https://github.com/ziademad02153/my-professional-portfolio.git
cd my-professional-portfolio
npm install
npm run dev
```

The site opens at `http://localhost:4331`.

| Command           | Purpose                             |
| ----------------- | ----------------------------------- |
| `npm run dev`     | Development server with live reload |
| `npm run build`   | Static production build in `dist/`  |
| `npm run preview` | Serve the production build locally  |
| `npm run check`   | Type-check the project              |
| `npm run format`  | Format the source with Prettier     |

## Structure

```text
src/
├── components/     One file per section of the page, plus small shared pieces
├── data/
│   └── content.ts  All text: projects, jobs, certificates, skills, links
├── layouts/
│   └── Base.astro  Document shell, fonts and canvases
├── pages/
│   └── index.astro The page, assembled from the components
├── scripts/
│   ├── main.ts     Scroll, layout, menu, dialogs and the frame loop
│   └── scenes/     One module per 3D scene
└── styles/
    └── main.css
public/             Images, logos, certificates, CV and the portrait's points
docs/               Pictures used in this file
```

To change what the site says, edit `src/data/content.ts`. A new certificate needs one entry there and an image with the same name in `public/certificates/`.

## How it is built

**One scroll position drives everything.** The page and both canvases read the same smoothed value on every frame, so the text and the 3D never drift apart.

**Scenes load in order of need.** Text appears first. The shaders of later scenes are compiled while the visitor is still on the opening screen.

**Sharpness follows the machine.** The scenes render about two million pixels at most, and step down in resolution when frames start to slip.

**It works without the show.** Content is readable with JavaScript turned off, animation stops for visitors who prefer reduced motion, and the page still works when WebGL is missing. Controls are reachable by keyboard.

## Deployment

The build is fully static, so any static host will serve it. On Vercel, import the repository and keep the detected Astro settings.

## Trademarks

Company names and logos belong to their owners.

## Contact

**Ziad Emad Allam**, Benha, Egypt

[Email](mailto:ziademadbts@gmail.com) · [LinkedIn](https://www.linkedin.com/in/ziad-emad-allam-02153z) · [GitHub](https://github.com/ziademad02153) · [ORCID](https://orcid.org/0009-0008-4323-791X)

© 2027 Ziad Emad Allam. All rights reserved.
