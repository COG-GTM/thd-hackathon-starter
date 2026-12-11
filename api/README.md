Build the app:

`docker build -t api:dev .`

Run the app: 

`docker run -e cookieSigningKey=$(openssl rand -hex 32) -v ${PWD}:/api -v /api/node_modules -p 3002:3002 --rm api:dev`

The API refuses to start unless `cookieSigningKey` is set to a high-entropy secret.
