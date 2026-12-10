# Prasannakumar Paramasivam — AI engineering portfolio

## Run and deploy

Use Node.js 20 or later. From this project directory, run:

    npm ci
    npm run dev

For deployment, run `npm run build` and upload the **contents of `dist/`** to a static host. For a Git-connected host, select this project directory as the root, `npm run build` as the build command, and `dist` as the output directory. The build supports a domain root or a subdirectory served with a trailing slash. Use `npm run preview` to inspect the production build locally.

## Editing

- Edit the portfolio content and links in `index.html` and the theme palettes in `src/style.css`.
- Set `data-default-study` on the hero figure to `latency`, `retrieval`, or `audio` to choose the opening. Preview any option with `?study=audio` (or the other study name). The latency comparison also renders as static HTML.
- The project controls display procedural frame and audio illustrations. Optional 3D previews load near the projects. Replace the resume PDF and portrait in `portfolio-assets/`.
- Contact opens a prefilled draft in the visitor’s email app. The visitor sends the draft there. The contact section also provides an email address and a copy control.

## Attribution

The portfolio adapts [Hamish Williams’s portfolio](https://github.com/HamishMW/portfolio). The upstream MIT notice is included in the project and the deployable assets. Site copy, resume and portrait belong to Prasannakumar Paramasivam.
