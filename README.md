# TBCHomeworkWithExpress

Express.js ბექენდ პროექტი სრული CRUD ოპერაციებით (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) სამი რესურსისთვის: `/user`, `/projects`, `/skills`.

## გაშვება

```bash
npm install
npm start
```

სერვერი გაეშვება მისამართზე: `http://localhost:3000`

## ტესტების გაშვება

```bash
npm test
```

## CRUD მეთოდები (Endpoints)

### 1. User (`/user`)
- **`GET /user`** (და `GET /user/:id`) — აბრუნებს მომხმარებლის მონაცემებს.
- **`POST /user`** — ქმნის/ამატებს მომხმარებელს (სავალდებულო ველები: `firstName`, `lastName`).
- **`PUT /user`** (და `PUT /user/:id`) — სრულად ანახლებს/ცვლის მომხმარებლის მონაცემებს.
- **`PATCH /user`** (და `PATCH /user/:id`) — ნაწილობრივ ანახლებს მომხმარებლის მითითებულ ველებს.
- **`DELETE /user`** (და `DELETE /user/:id`) — შლის მომხმარებელს.

### 2. Projects (`/projects`)
- **`GET /projects`** — აბრუნებს ყველა პროექტის მასივს.
- **`GET /projects/:id`** — აბრუნებს კონკრეტულ პროექტს `id`-ის მიხედვით.
- **`POST /projects`** — ამატებს ახალ პროექტს (სავალდებულო ველი: `title`).
- **`PUT /projects/:id`** — სრულად ანახლებს კონკრეტულ პროექტს.
- **`PATCH /projects/:id`** — ნაწილობრივ ანახლებს კონკრეტული პროექტის მითითებულ ველებს.
- **`DELETE /projects/:id`** — შლის პროექტს `id`-ის მიხედვით.

### 3. Skills (`/skills`)
- **`GET /skills`** — აბრუნებს ყველა ტექნიკურ უნარს კატეგორიების მიხედვით.
- **`GET /skills/:category`** — აბრუნებს კონკრეტული კატეგორიის უნარების მასივს.
- **`POST /skills`** (და `POST /skills/:category`) — ამატებს ახალ უნარს/უნარებს კატეგორიაში (მაგ: `{ "category": "languages", "skill": "Python" }` ან `{ "cloud": ["AWS", "GCP"] }`).
- **`PUT /skills`** (და `PUT /skills/:category`) — სრულად ანახლებს უნარების ობიექტს ან კონკრეტულ კატეგორიას.
- **`PATCH /skills`** (და `PATCH /skills/:category`) — ნაწილობრივ ანახლებს კატეგორიებს ან ცვლის კონკრეტულ უნარს (`{ "oldSkill": "...", "newSkill": "..." }`).
- **`DELETE /skills`** — შლის ყველა უნარს.
- **`DELETE /skills/:category`** — შლის კონკრეტულ კატეგორიას.
- **`DELETE /skills/:category/:skill`** — შლის კონკრეტულ უნარს მითითებული კატეგორიიდან.
