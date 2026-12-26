/*
 * Usage: NODE_PATH=/path/to/node_modules node scripts/check.cjs [URL]
 * Requires playwright-core and Chrome, or set WEBKIT=1 with Playwright WebKit installed.
 */
const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright-core')
const useWebKit = process.env.WEBKIT === '1'
const url = process.argv[2] || 'http://127.0.0.1:4600/'

async function open(page) {
  const response = await page.goto(url, { waitUntil: 'networkidle' })
  assert(response?.ok(), 'Page did not load')
}

async function ready(page) {
  await page.waitForFunction(() => document.querySelector('.city-tour[data-ready]')?.style.getPropertyValue('--intro'))
}

async function active(page, selector) {
  await page.waitForFunction(selector => {
    const element = document.querySelector(selector)
    return element && !element.closest('[inert]') && Number(getComputedStyle(element).opacity) > .5
  }, selector)
}

async function output(page, selector, expected) {
  await page.waitForFunction(({ selector, expected }) =>
    document.querySelector(selector)?.textContent.includes(expected), { selector, expected })
}

async function checkHash(page, hash) {
  await page.waitForURL(candidate => candidate.hash === hash)
}

const chapters = [
  ['#bengaluru', 'A fingerprint for a key'],
  ['#erlangen', 'From circuits to cars'],
  ['#dresden', 'Finding the fault'],
  ['#thesis', 'Which radios should listen?']
]

async function activeChapter(page, hash, title) {
  await checkHash(page, hash)
  await page.waitForFunction(title => {
    const headings = [...document.querySelectorAll('.chapter h2')]
    const article = headings.find(heading => heading.textContent.includes(title))?.closest('.chapter')
    return article && !article.inert && Number(getComputedStyle(article).opacity) > .5
  }, title)
  await page.locator(`.tour-controls a[href="${hash}"][aria-current="step"]`).waitFor()
}

async function contact(page) {
  await page.getByRole('link', { name: 'Contact', exact: true }).click()
  await checkHash(page, '#contact')
  const email = page.locator('#contact a[href^="mailto:"]')
  await email.waitFor({ state: 'visible' })
  assert((await email.getAttribute('href')).includes('@'))
  await page.locator('#contact a[href="#top"]').click()
  await checkHash(page, '#top')
  await active(page, '.hello')
}

async function story(page) {
  await open(page)
  await ready(page)
  await contact(page)
  await page.getByRole('link', { name: 'My story ↓' }).click()
  await activeChapter(page, ...chapters[0])
  await output(page, '#motor', 'Motor unlocked')
  const stand = page.getByRole('checkbox', { name: 'Lower the side stand' })
  await stand.check()
  await output(page, '#motor', 'Motor locked')
  await stand.uncheck()
  await output(page, '#motor', 'Motor unlocked')
  await page.reload()
  await ready(page)
  await activeChapter(page, ...chapters[0])
  for (const [hash, title] of chapters.slice(1)) {
    await page.locator(`.tour-controls a[href="${hash}"]`).click()
    await activeChapter(page, hash, title)
  }
  await page.goBack()
  await activeChapter(page, ...chapters[2])
  const matches = page.getByRole('checkbox', { name: 'Highlight similar failures' })
  await matches.uncheck()
  assert.equal(await matches.isChecked(), false)
  await matches.check()
  await page.goForward()
  await activeChapter(page, ...chapters[3])
  const receivers = page.getByRole('checkbox', { name: 'Use more receivers' })
  await receivers.check()
  assert(await receivers.isChecked())
  await receivers.uncheck()
  await page.getByRole('link', { name: 'Skip to work ↓' }).click()
  await checkHash(page, '#work')
  await active(page, '.work')
}

async function work(page) {
  await page.getByRole('button', { name: /Signal classification/ }).click()
  assert(await page.getByRole('slider', { name: 'Noise' }).isVisible())
  await page.getByRole('button', { name: /Built for fun/ }).click()
  const speed = page.getByRole('slider', { name: 'Replay speed' })
  await speed.press('End')
  await output(page, '#rate', '3×')
  await page.getByRole('button', { name: /Sprachboot/ }).click()
  await page.getByRole('button', { name: 'Show English' }).click()
  await output(page, '#translation', 'the key')
  await page.getByRole('button', { name: /Next word/ }).click()
  await output(page, '#translation', 'der Motor')
  await page.getByRole('button', { name: /Nest/ }).click()
  await page.getByRole('slider', { name: 'You paid' }).press('End')
  await output(page, '#paid', '€90')
  await output(page, '#balance', 'Each roommate owes you €30.')
}

async function fallback(page) {
  await open(page)
  await contact(page)
  await page.getByRole('link', { name: 'Work', exact: true }).click()
  await checkHash(page, '#work')
  assert(await page.getByRole('heading', { level: 1 }).isVisible())
  await page.getByRole('link', { name: 'My story ↓' }).click()
  await checkHash(page, '#bengaluru')
  assert(await page.locator('#bengaluru').evaluate(el => el.tagName === 'ARTICLE'))
  assert(await page.getByRole('heading', { name: 'Nest', exact: true }).isVisible())
  assert(await page.locator('.world').isHidden())
}

async function main() {
  const browser = useWebKit ? await webkit.launch() : await chromium.launch({
    channel: 'chrome', args: ['--enable-unsafe-swiftshader']
  })
  try {
    const cases = [
      ['phone header', { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }, async page => {
        await open(page)
        await ready(page)
        await contact(page)
        if (!useWebKit) {
          const zoom = await page.addStyleTag({ content: '* { text-size-adjust: 200% !important }' })
          await page.locator('#dresden.chapter').waitFor()
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
          await zoom.evaluate(style => style.remove())
          await ready(page)
        }
        await page.getByRole('link', { name: 'Work', exact: true }).tap()
        await checkHash(page, '#work')
        await active(page, '.work')
      }],
      ['desktop', { viewport: { width: 1440, height: 900 } }, async page => {
        await story(page)
        await work(page)
        await page.getByRole('link', { name: /Back to top/ }).click()
        await checkHash(page, '#top')
        await active(page, '.hello')
      }],
      ['mobile / reduced motion', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, async page => {
        await story(page)
        await work(page)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      }],
      ['keyboard, zoom and direct links', { viewport: { width: 1280, height: 720 } }, async page => {
        await open(page)
        await ready(page)
        await page.locator('summary').press('Enter')
        await page.locator('details a[href="#dresden"]').press('Enter')
        await activeChapter(page, ...chapters[2])
        // Option-Tab includes non-text form controls in macOS WebKit.
        await page.keyboard.press(useWebKit && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
        assert.equal(await page.evaluate(() => document.activeElement.name), 'matches')
        await page.setViewportSize({ width: 640, height: 360 })
        await page.locator('article#dresden').waitFor()
        assert(await page.locator('.world').isHidden())
        await page.setViewportSize({ width: 1280, height: 720 })
        await ready(page)
        await activeChapter(page, ...chapters[2])
        await page.goto(url + '#contact')
        await page.reload()
        await ready(page)
        await page.waitForFunction(() => document.querySelector('#contact').getBoundingClientRect().bottom <= innerHeight + 1)
      }],
      ['JavaScript disabled', { javaScriptEnabled: false }, fallback],
      ['WebGL unavailable', {}, async page => {
        await page.addInitScript(() => {
          const getContext = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (type, ...args) {
            return type.startsWith('webgl') ? null : getContext.call(this, type, ...args)
          }
        })
        await fallback(page)
      }]
    ]
    for (const [name, options, check] of cases) {
      const page = await browser.newPage(options)
      page.setDefaultTimeout(15000)
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      try {
        await check(page)
        assert.deepEqual(errors, [], 'Unexpected page errors')
        console.log('PASS', name)
      } catch (error) {
        console.error('FAIL', name, error.message)
        process.exitCode = 1
      } finally {
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
