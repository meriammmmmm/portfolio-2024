import base from './content/projects.json'
import en from './content/en.json'
import type { Glow } from './theme'

export type Lang = 'en' | 'fr' | 'ar'
type Case = { summary: string; overview: string; highlights: string[] }
export type Dict = {
  ui: typeof en.ui
  meta: Partial<Record<'role' | 'year' | 'type' | 'linkLabel', Record<string, string>>>
  projects: Record<string, Case>
}

export const english = en as unknown as Dict
export const loadDict = async (l: Lang): Promise<Dict> =>
  l === 'en' ? english
  : l === 'fr' ? ((await import('./content/fr.json')).default as unknown as Dict)
  : ((await import('./content/ar.json')).default as unknown as Dict)

/** Light behind each project, taken from the product's own brand: [top, bottom]. */
const glow: Record<string, Glow> = {
  'rh-recruitment': ['#a06bff', '#5a1fd0'], softydinner: ['#ffc061', '#ff7a1f'], annodoc: ['#ff6b57', '#d4142a'],
  'star-business': ['#efc65a', '#8a6414'], ostedhy: ['#4fd6e8', '#5f6bff'], 'imtiyaz-academy': ['#ffc065', '#1d7a80'],
  'we-quizz': ['#ff9a3d', '#2f7df0'], 'softy-skills': ['#ffd24a', '#2f7df0'], softyword: ['#b7a2ff', '#6a3fe0'],
  chichkhan: ['#b4cda7', '#5f7c56'], 'headbutt-barcelona': ['#58e0a0', '#0c7f5a'], 'mery-rose': ['#e0566f', '#7a1230'],
}

export type Project = {
  slug: string; title: string; type: string; company?: string; role: string; year?: string
  stack: string[]; demoLink: string; linkLabel?: string; glow: Glow; img: string
}
export const projects: Project[] = (base as Omit<Project, 'glow' | 'img'>[]).map(p => ({
  ...p,
  stack: p.slug === 'mery-rose' ? [] : p.stack,
  glow: glow[p.slug],
  img: `${import.meta.env.BASE_URL}work/${p.slug}.webp`,
}))
export const portrait = `${import.meta.env.BASE_URL}meriam.webp`

/** The skills on the site, with the names they go by in the project stacks. */
export const skills: { name: string; as?: string[] }[] = [
  { name: 'TypeScript' }, { name: 'JavaScript' }, { name: 'React.js', as: ['React'] }, { name: 'Next.js' },
  { name: 'Redux' }, { name: 'Tailwind CSS' }, { name: 'Node.js' }, { name: 'NestJS' }, { name: 'PostgreSQL' }, { name: 'Python' },
  { name: 'Strapi' }, { name: 'Docker' }, { name: 'CI/CD', as: ['GitLab CI/CD'] }, { name: 'Monorepo tooling', as: ['Nx'] },
  { name: 'Git' }, { name: 'GitHub' }, { name: 'WebSockets' }, { name: 'React Native' },
]
export const usedIn = (s: { name: string; as?: string[] }) =>
  projects.flatMap((p, i) => (p.stack.some(t => (s.as ?? [s.name]).includes(t)) ? [i] : []))

/** Put your CV at public/Meriam-Mhadhbi-CV.pdf, or set VITE_CV_URL. */
export const links = {
  cv: import.meta.env.VITE_CV_URL ?? `${import.meta.env.BASE_URL}Meriam-Mhadhbi-CV.pdf`,
  github: 'https://github.com/meriammmmmm',
  linkedin: 'https://www.linkedin.com/in/meriam-mhadhbi-563bb9285/',
  email: 'meriammhadhbi916@gmail.com',
  compose: 'mailto:meriammhadhbi916@gmail.com?subject=Hello%20Meriam&body=Hi%20Meriam,%0A%0AI%20found%20your%20portfolio%20and%20would%20like%20to%20connect.%0A%0A',
}
