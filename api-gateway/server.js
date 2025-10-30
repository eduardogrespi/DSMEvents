// DSMeventos-web-app/api-gateway/server.js

const express = require('express');
const dotenv = require('dotenv');
// Usado para redirecionar requisições para outros servidores
const { createProxyMiddleware } = require('http-proxy-middleware'); 
const jwt = require('jsonwebtoken'); // Para validar o token

// 1. Carrega as variáveis de ambiente
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// 2. Middleware de Autenticação (Validação do JWT)
const authMiddleware = (req, res, next) => {
    // Define as rotas que SÃO PÚBLICAS e não precisam de token
    if (
        req.path.startsWith('/auth/login') || // Login [cite: 36]
        req.path.startsWith('/auth/register') || // Cadastro [cite: 35]
        (req.path.startsWith('/events') && req.method === 'GET') // Listar/Detalhes dos Eventos [cite: 48, 49]
    ) {
        return next();
    }

    // Tenta obter o token do cabeçalho 'Authorization: Bearer <token>'
    const token = req.headers.authorization?.split(' ')[1]; 

    if (!token) {
        return res.status(401).send('Acesso negado. Token não fornecido.');
    }

    try {
        // Verifica se o token é válido usando o JWT_SECRET
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id; 
        next();
    } catch (error) {
        return res.status(401).send('Token inválido ou expirado.');
    }
};

// 3. Aplica o middleware a TODAS as requisições
app.use(authMiddleware);

// 4. Configuração dos Proxies (Redirecionamento para os Microserviços)

// Equipe 1: Serviço de Autenticação (Rotas: /auth/*, /users/*)
app.use(['/auth', '/users'], createProxyMiddleware({ 
    target: process.env.AUTH_SERVICE_URL, 
    changeOrigin: true 
}));

// Equipe 2: Serviço de Eventos (Rotas: /events/*)
app.use('/events', createProxyMiddleware({ 
    target: process.env.EVENTS_SERVICE_URL, 
    changeOrigin: true 
}));

// Equipe 3: Serviço de Inscrições (Rotas: /orders/*)
app.use('/orders', createProxyMiddleware({ 
    target: process.env.ORDERS_SERVICE_URL, 
    changeOrigin: true 
}));

// Rota de saúde para verificar se o Gateway está rodando
app.get('/', (req, res) => {
    res.send('API Gateway DSMeventos está online!');
});

app.listen(PORT, () => {
    console.log(`API Gateway rodando em http://localhost:${PORT}`);
    console.log(`Rotas protegidas estão ativas.`);
});