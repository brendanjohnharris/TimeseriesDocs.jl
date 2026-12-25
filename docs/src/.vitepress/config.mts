import { defineConfig } from 'vitepress'
import { tabsMarkdownPlugin } from 'vitepress-plugin-tabs'
import { mathjaxPlugin } from './mathjax-plugin'
import footnote from "markdown-it-footnote";
import path from 'path'
import githubLightIanthina from './themes/github-light-ianthina.json' with { type: 'json' }
import githubDarkIanthina from './themes/github-dark-ianthina.json' with { type: 'json' }

const mathjax = mathjaxPlugin()

function getBaseRepository(base: string): string {
    if (!base || base === '/') return '/';
    const parts = base.split('/').filter(Boolean);
    return parts.length > 0 ? `/${parts[0]}/` : '/';
}

const baseTemp = {
    base: 'REPLACE_ME_DOCUMENTER_VITEPRESS',// TODO: replace this in makedocs!
}

const navTemp = {
    nav: 'REPLACE_ME_DOCUMENTER_VITEPRESS',
}

const sidebarTemp = {
    sidebar: 'REPLACE_ME_DOCUMENTER_VITEPRESS',
}

// Documenter links to an index page as "/X/index", but VitePress knows the page as "/X/". Without
// this, the page is not marked in the menus, and its "Next page" is the home page.
const fixIndex = (entries: any[]): any[] => entries.map(({ link, items, ...rest }) => ({
    ...rest,
    ...(link && { link: link.replace(/\/index$/, '/') }),
    ...(items && { items: fixIndex(items) }),
}))

// Fold every package except that of the current page, which VitePress opens by itself
const sidebar = fixIndex(sidebarTemp.sidebar as any).map((entry) => (
    entry.items ? { ...entry, collapsed: true } : entry
))

const nav = [
    ...fixIndex(navTemp.nav as any),
    // {
    //     component: 'VersionPicker'
    // }
]

// https://vitepress.dev/reference/site-config
export default defineConfig({
    base: 'REPLACE_ME_DOCUMENTER_VITEPRESS',// TODO: replace this in makedocs!
    title: 'REPLACE_ME_DOCUMENTER_VITEPRESS',
    description: 'REPLACE_ME_DOCUMENTER_VITEPRESS',
    lastUpdated: true,
    cleanUrls: true,
    ignoreDeadLinks: true,
    outDir: 'REPLACE_ME_DOCUMENTER_VITEPRESS', // This is required for MarkdownVitepress to work correctly...
    head: [
        ['link', { rel: 'icon', href: 'REPLACE_ME_DOCUMENTER_VITEPRESS_FAVICON' }],
        ['script', { src: `${getBaseRepository(baseTemp.base)}versions.js` }],
        // ['script', {src: '/versions.js'], for custom domains, I guess if deploy_url is available.
        ['script', { src: `${baseTemp.base}siteinfo.js` }]
    ],

    vite: {
        plugins: [
            mathjax.vitePlugin,
        ],
        define: {
            __DEPLOY_ABSPATH__: JSON.stringify('REPLACE_ME_DOCUMENTER_VITEPRESS_DEPLOY_ABSPATH'),
        },
        resolve: {
            alias: {
                '@': path.resolve(__dirname, '../components')
            }
        },
        optimizeDeps: {
            exclude: [
                '@nolebase/vitepress-plugin-enhanced-readabilities/client',
                'vitepress',
                '@nolebase/ui',
            ],
        },
        ssr: {
            noExternal: [
                // If there are other packages that need to be processed by Vite, you can add them here.
                '@nolebase/vitepress-plugin-enhanced-readabilities',
                '@nolebase/ui',
            ],
        },
    },
    markdown: {
        config(md) {
            md.use(tabsMarkdownPlugin)
            md.use(footnote)
            mathjax.markdownConfig(md)
        },
        theme: {
            light: githubLightIanthina,
            dark: githubDarkIanthina
        }
    },
    themeConfig: {
        outline: 'deep',
        logo: 'REPLACE_ME_DOCUMENTER_VITEPRESS',
        search: {
            provider: 'local',
            options: {
                detailedView: true
            }
        },
        nav,
        sidebar,
        editLink: 'REPLACE_ME_DOCUMENTER_VITEPRESS',
        socialLinks: [
            { icon: 'github', link: 'REPLACE_ME_DOCUMENTER_VITEPRESS' }
        ],
        footer: {
            message: 'Made with <a href="https://luxdl.github.io/DocumenterVitepress.jl/dev/" target="_blank"><strong>DocumenterVitepress.jl</strong></a><br>',
            copyright: `© Copyright ${new Date().getUTCFullYear()}.`
        }
    }
})
