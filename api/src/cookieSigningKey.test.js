const request = require('supertest')
const Keygrip = require('keygrip')

// Separate database so app.test.js clearing accounts in parallel can't race this suite.
process.env.mongoUrl = 'mongodb://localhost:27017/cookie-signing-key-test'

const loadApp = cookieSigningKey => {
  if (cookieSigningKey === undefined) {
    delete process.env.cookieSigningKey
  } else {
    process.env.cookieSigningKey = cookieSigningKey
  }
  jest.resetModules()
  return require('./app')
}

const getCookie = (setCookie, name) =>
  setCookie
    .map(cookie => cookie.split(';')[0])
    .find(cookie => cookie.startsWith(`${name}=`))
    .slice(name.length + 1)

describe('cookie signing key', () => {
  it.each([undefined, '', '   ', 'secretkey1'])(
    'refuses to start when cookieSigningKey is %p',
    cookieSigningKey => {
      expect(() => loadApp(cookieSigningKey)).toThrow(/cookieSigningKey/)
    }
  )

  it('signs session cookies with the configured key only', async () => {
    const app = loadApp('test-cookie-signing-key')
    const Account = require('mongoose').model('Account')
    await Account.deleteMany({})

    const credentials = { username: 'key-user', password: 'key-password' }
    await request(app)
      .post('/auth/register')
      .type('form')
      .send(credentials)
      .expect(200)
    const login = await request(app)
      .post('/auth/login')
      .type('form')
      .send(credentials)
      .expect(200)

    const setCookie = login.headers['set-cookie']
    const signed = `express:sess=${getCookie(setCookie, 'express:sess')}`
    const signature = getCookie(setCookie, 'express:sess.sig')

    expect(
      new Keygrip(['test-cookie-signing-key']).verify(signed, signature)
    ).toBe(true)
    expect(new Keygrip(['secretkey1']).verify(signed, signature)).toBe(false)
  })
})
