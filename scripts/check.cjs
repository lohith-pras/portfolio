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
  ['#thesis', 'Tracking on less power']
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
  await active(page, '.bench')
  await checkHash(page, '#bench')
  await output(page, '#battery', 'Locked')
  const unlock = page.locator('#unlock')
  await unlock.press('Enter')
  await output(page, '#battery', 'Motor running')
  await unlock.press('Enter')
  await output(page, '#battery', 'Locked')
  await page.locator('.tour-controls a[href="#bengaluru"]').click()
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
  const lab = name => page.locator('.lab-steps').getByRole('button', { name }).click()
  await page.getByText('Explore the lab').click()
  await output(page, '#lab', 'Columns')
  await lab('Ask')
  await output(page, '#lab', 'Tester 6')
  await page.getByRole('button', { name: /Ask another/ }).click()
  await output(page, '#lab', 'passed when tested again')
  await lab('Sigma')
  await output(page, '#lab', 'Fail 12')
  await lab('Retest')
  await page.getByRole('slider', { name: 'Noise' }).press('Home')
  await output(page, '#lab', '0 accepted on retest')
  await lab('Match')
  await output(page, '#lab', 'Closest 5 of 240')
  await page.getByRole('checkbox', { name: 'Find similar' }).uncheck()
  await output(page, '#lab', 'Latest 5 of 240')
  await page.goForward()
  await activeChapter(page, ...chapters[3])
  const phones = page.getByRole('checkbox', { name: 'Connect both phones' })
  await phones.uncheck()
  assert.equal(await phones.isChecked(), false)
  await phones.check()
  await page.locator('.chapter:not([inert]) .how summary').click()
  assert(await page.locator('.chapter:not([inert]) .how dl').isVisible())
  await page.getByRole('link', { name: 'Skip to home ↓' }).click()
  await checkHash(page, '#home')
  await active(page, '.work')
}

async function work(page) {
  await page.getByRole('button', { name: /Formula 1/ }).click()
  const speed = page.getByRole('slider', { name: 'Replay speed' })
  await speed.press('End')
  await output(page, '#rate', '3×')
  await page.getByRole('button', { name: 'Cricket', exact: true }).click()
  await page.getByRole('button', { name: 'Bowl', exact: true }).click()
  // Pressed before he reaches the crease: the ball waits, then the button turns into the shot.
  await output(page, '[name=bat]', page.viewportSize().width === 390 ? 'Bowl again' : 'Hit!')
  await output(page, '#runs', '1 ball')
  await page.getByRole('button', { name: /Sprachboot/ }).click()
  await page.getByRole('button', { name: 'Show English' }).click()
  await output(page, '#translation', 'the key')
  await page.getByRole('button', { name: /Next word/ }).click()
  await output(page, '#translation', 'der Motor')
  await page.getByRole('button', { name: /Vigil/ }).click()
  assert(await page.getByRole('slider', { name: 'Load' }).isVisible())
}

async function fallback(page) {
  await open(page)
  await contact(page)
  await page.getByRole('link', { name: 'Projects', exact: true }).click()
  await checkHash(page, '#home')
  assert(await page.getByRole('heading', { level: 1 }).isVisible())
  await page.getByRole('link', { name: 'My story ↓' }).click()
  await checkHash(page, '#bench')
  assert(await page.locator('#bench').evaluate(el => el.tagName === 'ARTICLE'))
  assert(await page.getByRole('heading', { name: 'Vigil', exact: true }).isVisible())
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
        await page.getByRole('link', { name: 'Projects', exact: true }).tap()
        await checkHash(page, '#home')
        await active(page, '.work')
      }],
      ['desktop', { viewport: { width: 1440, height: 900 } }, async page => {
        await open(page)
        await ready(page)
        await page.evaluate(() => scrollTo(0, innerHeight * .12))
        await page.waitForFunction(() => Number(document.querySelector('.city-tour').style.getPropertyValue('--intro')) < .9)
        // The button still works while it leaves with the name. An ordinary click retries by scrolling, which hides an inert link.
        await page.getByRole('link', { name: 'My story ↓' }).click({ force: true })
        await checkHash(page, '#bench')
        await active(page, '.bench')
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
        await page.locator('header summary').press('Enter')
        await page.locator('details a[href="#dresden"]').press('Enter')
        await activeChapter(page, ...chapters[2])
        // Option-Tab includes non-text form controls in macOS WebKit.
        await page.keyboard.press(useWebKit && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
        assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Explore the lab')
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
      ['studio objects follow the page', { viewport: { width: 1280, height: 720 } }, async page => {
        await page.goto(url + '#home')
        await ready(page)
        await active(page, '.work')
        const cursor = (x, y) => page.evaluate(([x, y]) => {
          const main = document.querySelector('main')
          main.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y }))
          return main.style.cursor
        }, [x, y])
        // The lowest picking point sits over the PC, right of the text and above the list.
        const spot = await page.evaluate(() => {
          const main = document.querySelector('main')
          for (let y = 560; y > 200; y -= 12) for (let x = 760; x < 1060; x += 12) {
            main.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y }))
            if (main.style.cursor === 'pointer') return [x, y]
          }
        })
        assert(spot, 'Nothing to pick in the studio')
        await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
        const top = await page.evaluate(() => document.querySelector('main').getBoundingClientRect().top)
        assert(top < 0)
        await page.waitForTimeout(400)
        assert.equal(await cursor(spot[0], spot[1] + top), 'pointer')
        await page.mouse.click(spot[0], spot[1] + top)
        assert.equal(await page.locator('.work nav [aria-pressed=true]').textContent(), 'Vigil')
        // Mini-me stands to the right of the PC. He answers a click himself and leaves the project alone.
        await page.getByRole('button', { name: 'Formula 1', exact: true }).click()
        await page.waitForTimeout(2500)
        assert.equal(await cursor(1104, 470 + top), 'pointer')
        await page.mouse.click(1104, 470 + top)
        assert.equal(await page.locator('.work nav [aria-pressed=true]').textContent(), 'Formula 1')
      }],
      ['rotating keeps the list and scene together', { viewport: { width: 1280, height: 720 } }, async page => {
        await page.goto(url + '#home')
        await ready(page)
        await active(page, '.work')
        await page.getByRole('button', { name: 'Vigil', exact: true }).click()
        await page.setViewportSize({ width: 720, height: 390 })
        await page.locator('article#dresden').waitFor()
        await page.setViewportSize({ width: 1280, height: 720 })
        await ready(page)
        await page.getByRole('link', { name: 'Skip to home ↓' }).or(page.getByRole('link', { name: /Back to top/ })).waitFor()
        await page.evaluate(() => { location.hash = ''; location.hash = 'home' })
        await active(page, '.work')
        assert.equal(await page.locator('.work nav [aria-pressed=true]').textContent(), 'Formula 1')
        assert(await page.getByRole('heading', { name: 'My pit wall' }).isVisible())
        await page.getByRole('button', { name: 'Vigil', exact: true }).click()
        assert(await page.getByRole('heading', { name: 'Vigil', exact: true }).isVisible())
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
      }],
      ['resize journey and contact', { viewport: { width: 1440, height: 900 } }, async page => {
        await page.goto(url + '#dresden')
        await ready(page)
        await activeChapter(page, ...chapters[2])
        await page.setViewportSize({ width: 1440, height: 720 })
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        await activeChapter(page, ...chapters[2])
        await page.setViewportSize({ width: 1280, height: 720 })
        await page.goto(url + '#contact')
        const inContact = () => page.waitForFunction(() => {
          const rect = document.querySelector('#contact').getBoundingClientRect()
          return rect.top < innerHeight && rect.bottom > 0
        })
        await inContact()
        await page.setViewportSize({ width: 640, height: 360 })
        await page.locator('article#dresden').waitFor()
        await inContact()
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
