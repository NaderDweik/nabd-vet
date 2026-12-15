# Nabd Veterinary Clinic

Calm, careful care for dogs, cats, rabbits and birds in Abdoun.

**Live demo:** [English](https://naderdweik.github.io/nabd-vet/) · [العربية](https://naderdweik.github.io/nabd-vet/ar/)

> **Concept project.** Nabd Veterinary Clinic is a fictional business, not a real client. This site was designed and built as a portfolio piece by Nibnee.

![Nabd Veterinary Clinic, English version](screenshots/en.webp)

<details>
<summary>Arabic version</summary>

![Nabd Veterinary Clinic, Arabic version](screenshots/ar.webp)

</details>

## The brief (fictional)

Pet owners tracked vaccines in their heads and in old phone notes. Birthdays were forgotten, weights were never written down, and every new symptom meant a long call to ask whether it could wait.

## The solution

A friendly bilingual site with a pet profile for every animal, an automatic vaccine tracker that marks doses due, overdue or done, a symptom checklist that flags urgent cases with an emergency call banner, and a weight history drawn as a live chart.

## Features

- Pet profiles with age calculated from the birthday
- Vaccine schedule by species, marked due, overdue or done
- Symptom checklist with urgent-case alerts
- Online booking that only offers free time slots
- Weight history charted over time

## Pages

Home · My pets · Vaccines · Book a visit · Our vets

## Built with

- [Astro](https://astro.build) and TypeScript
- English (`/`) and right-to-left Arabic (`/ar`)

## Run it locally

Needs Node 22.12 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static build in dist/
```

## Code layout

- `src/site/`: the website itself: page sections, content in both languages, and artwork
- `src/layouts/Shell.astro`: HTML shell, photo credits and language switch
- `src/pages/`: the English and Arabic routes

Photos are from [Unsplash](https://unsplash.com), loaded from its CDN, with photographers credited in the site footer.
