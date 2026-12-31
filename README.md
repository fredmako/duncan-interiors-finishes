# Duncan Interiors & Finishes

A responsive Bootstrap 5 portfolio and lead-generation website for Duncan Ondieki's interior design, renovation and finishing business.

## Foundation
- Selected starting template: FineOak (uiCookies), a seven-page Bootstrap 5 interior design template.
- This repository contains a tailored implementation using Bootstrap 5 and vanilla JavaScript, with an editorial black, ivory and muted-gold visual direction.
- Supabase-ready project portfolio, image storage and enquiry form integration.

## Pages
- Home — `index.html`
- About — `about.html`
- Services — `services.html`
- Gallery — `gallery.html`
- Portfolio — `portfolio.html`
- Project detail template — `portfolio-single.html`
- Contact — `contact.html`

## Local preview
Open `index.html` in a browser or serve this folder with any static HTTP server.

## Supabase setup
1. Create a dedicated Supabase project for this website.
2. Run `supabase/schema.sql` in the project's SQL editor.
3. Copy `assets/js/supabase-config.example.js` to `assets/js/supabase-config.js`.
4. Set the project URL and publishable key in the copied file.
5. Load `supabase-config.js` before `app.js` on the contact page. Never expose a service-role or secret key in browser code.
6. Set trusted `app_metadata.role = admin` for the account that will manage projects and enquiries.

The current contact form falls back to a prefilled WhatsApp message until Supabase configuration is added. Public portfolio queries and the future admin dashboard will be connected after the dedicated project is created.

## Contact details currently supplied
- Duncan Ondieki
- Phone / WhatsApp: +254 759 158 913

Email and business location are intentionally omitted until confirmed.

## Photography
Images currently used in the homepage and gallery are temporary inspiration images, not claims of Duncan's completed work. Replace them with authentic project photos before public launch. The portrait is provisional and should be approved by Duncan before publication.

## Hosting
Target initial hosting: GitHub Pages (free static hosting). No deployment workflow is enabled and no deployment has been performed. Supabase is a separate backend service; confirm the target organization and any quoted costs before provisioning.

## Template reference
FineOak — https://uicookies.com/downloads/fineoak-free-responsive-bootstrap-website-template/
FineOak is described by its publisher as Bootstrap 5, seven pages, no jQuery, and free for personal and commercial use. Review the publisher's current license before distribution.
