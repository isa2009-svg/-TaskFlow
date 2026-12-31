# TaskFlow — 12 практических работ

Один проект на HTML/JavaScript и Node.js 22. Firebase хранит задачи; Redis — отдельный сервис для демонстрации связи контейнеров. Внешние сервисы не подключены автоматически. Команды приведены для PowerShell в папке проекта.

## Локальный запуск

```powershell
npm ci
npm run lint
npm test
npm run build
npm start
```

Открыть http://localhost:8080. Без конфигурации Firebase авторизация отключена; сервер и страница доступны. Не закрывайте терминал, пока используете сайт.

## 1. Firebase (35 баллов)

### 1.1 Authentication
1. https://console.firebase.google.com/ → Create project → Add app → Web.
2. Скопируйте объект firebaseConfig в `public/firebase-config.mjs`, оставив `export const firebaseConfig = ...`.
3. Authentication → Sign-in method → Email/Password и Google → Enable. Для Google выберите email поддержки проекта. В Authentication → Settings → Authorized domains добавьте `localhost`, если его нет.
4. Запустите `npm start`; зарегистрируйте двух тестовых пользователей с разными email. Проверьте Login, Google, Logout и отображение имени/email. Сделайте скриншот Authentication → Users.

### 1.2 Firestore CRUD
В консоли создайте Firestore Database. В задании указан тестовый режим; безопаснее сразу выбрать закрытый режим и опубликовать правила из `firestore.rules` (если преподаватель требует test mode, не храните реальные данные и сразу замените открытые правила). Коллекция `tasks` появится после добавления первой задачи. Откройте две вкладки, войдите в один аккаунт, добавьте задачу, измените статус и удалите. `onSnapshot()` обновит список автоматически. Снимите скриншот двух вкладок.

### 1.3 Security Rules
Firestore → Rules → вставьте `firestore.rules` → Publish. Чтение разрешено всем авторизованным, изменение и удаление только владельцу, подмена владельца запрещена. Проверки в Rules Playground или двумя аккаунтами:

| Действие | Ожидание |
|---|---|
| Неавторизованный читает/создает | Deny |
| Авторизованный создает запись от своего UID | Allow |
| Авторизованный меняет done своей записи | Allow |
| Другой UID изменяет или удаляет чужую запись | Deny |
| Владелец удаляет запись | Allow |

Для проверки создания через Playground укажите title (string), done (boolean), userId (UID), createdAt (timestamp, равный времени запроса); проще проверить реальным созданием из интерфейса, использующим serverTimestamp(). Для update/delete сначала создайте документ через сайт и укажите его путь `/tasks/ID`. Сохраните фактические результаты, а не эту таблицу ожиданий.

### 1.4 Firebase Hosting
```powershell
npm install -g firebase-tools
firebase login
firebase use --add
npm run build
firebase deploy --only hosting,firestore:rules
```
Конфигурация `firebase.json` уже создана; если нужно выполнить именно `firebase init hosting`, выберите свой проект, public directory `dist/public`, SPA: No, GitHub automation: No, не перезаписывайте index.html. После этого повторите build. При необходимости установите Firebase CLI согласно официальной документации. Откройте URL, который напечатает CLI (`https://<ваш-project-id>.web.app`). Проверьте с телефона.

## 2. Docker (35 баллов)
Нужен запущенный Docker Desktop с Compose версии 2.24.4+.

### 2.1 Dockerfile
```powershell
docker build -f Dockerfile.v1 -t my-web-app:v1 .
docker run --rm -d --name taskflow-v1 -p 8080:8080 my-web-app:v1
```
Откройте http://localhost:8080. Перед следующим запуском остановите контейнер: `docker stop taskflow-v1`. Файл Dockerfile.v1 — исходная версия, .dockerignore исключает ненужные файлы.

### 2.2 Multi-stage Build
```powershell
docker build -t my-web-app:v2 .
docker images my-web-app
```
`Dockerfile` собирает проект в builder и копирует только dist в Node Alpine. Заполните таблицу фактическими числами:

| Image | Размер |
|---|---|
| my-web-app:v1 | ___ MB |
| my-web-app:v2 | ___ MB |
| Экономия (v1 − v2) | ___ MB |

### 2.3 Docker Compose
```powershell
Copy-Item .env.example .env
```
Замените значение REDIS_PASSWORD в .env своим случайным локальным паролем (не публикуйте файл). Остановите локальный Node, если он еще занимает 8080.
```powershell
docker compose up -d --build
docker compose ps
Invoke-RestMethod http://localhost:8080/api/status
```
Ожидается два контейнера и `redis: connected`. Redis использует постоянный volume и пароль; приложение проверяет связь через Redis PING. Задачи по-прежнему хранятся в Firestore. Если Redis еще запускается, повторите запрос.

### 2.4 Масштабирование
```powershell
docker compose down
docker compose -f docker-compose.yml -f docker-compose.scale.yml up -d --build --scale web=3
docker compose -f docker-compose.yml -f docker-compose.scale.yml ps
1..9 | ForEach-Object { (Invoke-RestMethod http://localhost:8080/api/status).hostname }
```
Ожидается три web-контейнера, Redis и Nginx. Nginx распределяет запросы, в выводе должны быть разные hostname. Обновляйте страницу браузера. Скриншот вывода — доказательство. Остановить: `docker compose -f docker-compose.yml -f docker-compose.scale.yml down`.

## 3. CI/CD (30 баллов)

### 3.1 CI
Создайте пустой GitHub репозиторий и выполните (подставьте свой URL):
```powershell
git init
git add .
git commit -m "Initial TaskFlow project"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```
Если Git еще не настроен, настройте имя/email. В Actions откройте `CI-CD`. Job test выполняет npm ci, синтаксический lint (node --check), два теста и build. Снимите фактический зеленый статус. Дополнительные jobs будут пропущены до подключения сервисов.

### 3.2 Docker Hub
Создайте репозиторий `my-web-app` в Docker Hub и access token с правом записи. В GitHub Settings → Secrets and variables → Actions добавьте repository secrets `DOCKER_USERNAME` (логин) и `DOCKER_PASSWORD` (токен). В Variables добавьте `ENABLE_DOCKER=true`. Сделайте commit и push; в Actions проверьте job docker, в Docker Hub — тег latest и тег commit SHA. Не вставляйте токены в исходники.

### 3.3 CD
В Firebase настройте GitHub Hosting integration через `firebase init hosting:github` либо создайте предназначенный для деплоя сервисный аккаунт с минимально необходимыми разрешениями (см. https://github.com/FirebaseExtended/action-hosting-deploy). Если CLI создал другой workflow, не оставляйте два активных деплоя: используйте предоставленный ci.yml, указав в нем имя сгенерированного GitHub secret, либо добавьте `FIREBASE_SERVICE_ACCOUNT` как repository secret с JSON ключом. В Variables установите `FIREBASE_PROJECT_ID` и `ENABLE_FIREBASE=true`. Job deploy зависит от test и работает только на push в main. Измените заголовок на странице public/index.html, закоммитьте, отправьте и проверьте реальный Hosting URL. Firestore Rules публикуются отдельно командой из 1.4.

### 3.4 Failed и исправление
Временно добавьте в `test/server.test.mjs` строку:
```js
test('intentional failure',()=>assert.equal(1,2));
```
```powershell
git add test/server.test.mjs
git commit -m "Demonstrate failing test"
git push
```
Убедитесь в красном статусе test и пропуске deploy/docker. Сайт должен остаться на предыдущей рабочей версии. Затем удалите строку:
```powershell
git add test/server.test.mjs
git commit -m "Fix failing test"
git push
```
Проверьте Success. При необходимости настоящий rollback опубликованной версии выполняется из Firebase Hosting → Release history → Roll back. Не делайте его, если требуется только демонстрация блокировки.

Қорытынды (есепке, нақты тексерістен кейін): CI/CD жүйесі кодты автоматты түрде тексеруге мүмкіндік береді. Тест сәтсіз аяқталса, өндірістік ортаға орналастыру тоқтайды. Бұл қосымшаның тұрақтылығын арттырады.

## Что действительно проверено при подготовке
- `npm run lint`: 6 файлов, успешно.
- `npm test`: 2 теста прошли (HTTP и Redis без настройки).
- `npm run build`: успешно.
- Firebase, реальные Redis/Docker-контейнеры, GitHub Actions и Hosting не запускались в среде подготовки. Внешние URL, размеры образов и скриншоты не выдуманы.
