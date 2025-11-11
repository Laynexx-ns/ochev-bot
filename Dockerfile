FROM oven/bun:1 AS base

WORKDIR /usr/src/app
FROM base AS install

RUN mkdir -p /temp/dev
COPY package.json bun.lock /temp/dev/

RUN cd /temp/dev && bun i --frozen-lockfile

RUN mkdir -p /temp/prod
COPY package.json bun.lock /temp/prod/
RUN cd /temp/prod && bun i --frozen-lockfile --production

FROM base AS prerelease
COPY --from=install /temp/dev/node_modules node_modules
COPY . .

FROM base AS release

COPY .env .
COPY --from=install /temp/prod/node_modules node_modules
COPY --from=prerelease /usr/src/app/index.ts .
COPY --from=prerelease /usr/src/app/package.json .

USER bun
EXPOSE 3002/tcp
ENTRYPOINT [ "bun", "run", "index.ts" ]
