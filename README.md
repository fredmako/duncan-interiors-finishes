# Duncan Interiors & Finishes

A responsive Bootstrap 5 portfolio and lead-generation website for Duncan Ondieki's interior design, renovation and finishing business.

## Confirmed foundation
- Selected template: FineOak (uiCookies), adapted with Bootstrap 5 and vanilla JavaScript.
- Visual direction: premium charcoal, ivory and muted metallic gold.
- Production hosting: Vercel — https://duncan-interiors-finishes.vercel.app
- Source repository: https://github.com/fredmako/duncan-interiors-finishes
- Main branch is connected to the Vercel production project.
- Primary contact: Duncan Ondieki, +254 759 158 913 (phone and WhatsApp).

## Pages
- Home — `index.html`
- About — `about.html`
- Services — `services.html`
- Gallery — `gallery.html`
- Portfolio — `portfolio.html`
- Project detail template — `portfolio-single.html`
- Contact — `contact.html`

## Services shown
- Interior design.
- Floor and wall tiling.
- Gypsum board ceilings and partitions.
- Interior and exterior painting.
- Exterior finishing.
- Renovation works.

## Photography and portfolio integrity
- The About page uses `assets/images/duncan-about-portrait-final.webp`. The previous `duncan-about-portrait-hq.webp` asset was found not to render in the production browser QA and is no longer referenced.
- Gallery and homepage interior photographs are temporary inspiration images, clearly labelled as not Duncan's completed projects.
- The Portfolio page is intentionally an honest empty state until authentic completed-project photographs and details are supplied. Do not invent projects, testimonials, client names, ratings or project statistics.
- Obtain Duncan's approval of the portrait likeness before wider promotional use.

## Contact and enquiry behavior
- Phone and WhatsApp links use +254 759 158 913.
- The contact form currently prepares a WhatsApp message; it does not store enquiries in a database.
- No business email or physical location is published because neither has been confirmed.
- Do not claim that website enquiries are saved or delivered to a CRM/database until a real backend is provisioned and the end-to-end flow is tested.

## Backend direction
- The current public website is static and does not need a backend for its present pages and WhatsApp contact route.
- If server-side functionality becomes necessary, assess Cloudflare Workers with D1 for enquiry/project metadata and R2 for images.
- Supabase is not provisioned and must not be provisioned without a specific requirement and renewed approval. Existing Supabase-ready code/schema is dormant.

## Local preview
Open `index.html` in a browser or serve this folder with any static HTTP server.

## Current release notes
- About portrait display fix: switch the page to the valid `duncan-about-portrait-final.webp` asset after TinyFish identified the previous HQ asset as malformed in production.
- Portfolio changed from sample project cards to a real-project-first empty state; inspiration remains in the Gallery.
- Home CTAs distinguish inspiration from completed work and the process section sets expectations around scope, quotation and communication.
- Contact form button and notice now describe the WhatsApp fallback accurately.

## Template reference
FineOak — https://uicookies.com/downloads/fineoak-free-responsive-bootstrap-website-template/
FineOak is described by its publisher as a Bootstrap 5, seven-page template. Review the publisher's current licence before distribution.
