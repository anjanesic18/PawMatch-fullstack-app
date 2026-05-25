#  Base image
FROM node:20-alpine

#  Radni folder unutar containera
WORKDIR /app

#  Kopiramo package fajlove
COPY package*.json ./

#  Instaliramo dependencies
RUN npm ci

#  Kopiramo ostatak projekta
COPY . .

#  Build aplikacije
RUN npm run build

#  Otvaramo port
EXPOSE 3000

#  Startujemo aplikaciju
CMD ["npm", "start"]

