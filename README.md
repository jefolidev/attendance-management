# Ponto Digital

Tutorial simples para instalar o sistema em um computador e acessá-lo pelos outros dispositivos da mesma rede local.

## O que você precisa

- Um computador Windows para hospedar o sistema.
- [Bun](https://bun.sh/) para instalar e executar a API.
- [Node.js](https://nodejs.org/) (que inclui o npm) para instalar e executar o site.
- O código do projeto nesse computador.

## 1. Prepare a API

Abra o PowerShell na pasta do projeto e execute:

```powershell
cd api # Esse comando abre a pasta do backend
bun install # Esse instala os pacotes do backend
```

Crie o arquivo `api/.env` com estas configurações. Troque o valor de `JWT_SECRET` por uma senha longa e privada:

```env
DATABASE_URL="file:./dev.db"
HOST=0.0.0.0
PORT=3000
JWT_SECRET="vou-te-mandar-no-zap-zap"
```

Prepare o banco e crie a conta de administrador:

```powershell
bun run prisma:generate
bun run prisma:migrate
bun run prisma:seed
```

Guarde o usuário e a senha de administrador. O banco SQLite ficará em `api/dev.db`.

## 2. Prepare o site

Abra outro PowerShell na pasta do projeto:

```powershell
cd web
npm install
```

Descubra o endereço IPv4 do computador que vai hospedar o sistema:

```powershell
ipconfig
```

Na conexão Wi-Fi ou Ethernet em uso, anote o **Endereço IPv4**, por exemplo `192.168.1.25`. Edite `web/.env.local` e defina a URL da API com esse endereço:

```env
VITE_API_URL=http://192.168.1.25:3000/api
```

Substitua `192.168.1.25` pelo endereço IPv4 encontrado. Se `web/.env.local` ainda não existir, crie-o. Sempre que esse endereço mudar, atualize o arquivo e reinicie o site.

## 3. Inicie o sistema

Deixe a API rodando em um PowerShell:

```powershell
cd api
bun run start:dev
```

Deixe o site rodando em outro PowerShell:

```powershell
cd web
npm run start
```

Mantenha as duas janelas abertas enquanto o sistema estiver em uso. Para desligar, pressione `Ctrl+C` em cada janela.

## 4. Acesse pela rede local

No computador que hospeda o sistema, abra `http://localhost:5173`. Em outro computador ou celular conectado à mesma rede, abra:

```text
http://ENDERECO-IP-DO-COMPUTADOR:5173
```

Por exemplo: `http://192.168.1.25:5173`. Entre com o usuário e a senha de administrador definidos no arquivo `api/.env`.

Se o Windows perguntar sobre o Firewall, permita o acesso em **redes privadas**. Se outros dispositivos ainda não conseguirem conectar, crie regras de entrada para TCP nas portas `5173` (site) e `3000` (API) no Firewall do Windows. Os dispositivos precisam estar na mesma rede; não configure encaminhamento dessas portas no roteador para acesso pela internet.

## Executar novamente

Depois da instalação inicial, basta iniciar a API e o site nos dois PowerShells usando os comandos da seção 3. Os dados ficam no arquivo `api/dev.db`; faça cópias de segurança desse arquivo regularmente.
