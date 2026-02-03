const express = require('express');
const app = express();
const bodyParser = require('body-parser');

// librerias de node
const fs = require('fs'); // file system
const path = require('path');
const usersFilePath = path.join(__dirname, 'users.json');

// importar middleware
const LoggerMiddleware = require('./middlewares/logger');
const errorHandler = require('./middlewares/errorHandler');

// importar validador
const { validatedUser } = require('./utils/validation');


const PORT = process.env.PORT || 3000;
app.use(bodyParser.json()); // agregar el body-parser para que la data se mande en json
app.use(bodyParser.urlencoded({ extended: true })); // config para formularios
app.use(LoggerMiddleware); // indicamos que se usara el middleware

app.get('/user/:id', (req, res) => {
    const userId = req.params.id;
    res.send(`El id es ${userId}`)
});


app.get('/search', (req, res) =>{
    const terms = req.query.termino || 'No especificado';
    const category = req.query.categoria || 'Todas';

    res.send(`
        <h2>Resultados de la busqueda</h2>
        <p>Término ${terms}</p>
        <p>Categoria ${category}</p>
    `)
});

// procesar formularios
app.post('/form', (req, res) => {
    const name = req.body.name || 'Anonimo';
    const email = req.body.email || 'No proporcionado';
    res.json({
        message: 'Datos recibidos',
        data: {
            name,
            email,
        }
    })
});



app.post('/api/data', (req, res) => {
    const data = req.body;

    if(!data || Object.keys(data).length === 0) {
        return res.status(400).json({error: 'No se recibieron datos'});
    }

    res.status(201).json({
        message: 'Datos JSON recibidos',
        data
    })
});

app.get('/users', (req, res) => {
    fs.readFile(usersFilePath, 'utf-8', (err, data) =>{
        if(err) {
            return res.status(500).json({ error: 'Error con la conexion.' })
        }
        const users = JSON.parse(data);
        res.json(users);
    });
});

app.post('/users', (req, res) => {
    const newUser = req.body;
    fs.readFile(usersFilePath, 'utf-8', (err, data) => {
        if (err) {
            return res.status(500).json({error: 'Error con la conexion'});
        }

        const users = JSON.parse(data);

        const validation = validatedUser(newUser, users);
        if(!validation.isValid) {
            return res.status(400).json({error: validation.error});
        }

        users.push(newUser);
        fs.writeFile(usersFilePath, JSON.stringify(users, null, 2), (err) => {
            if (err) {
                return res.status(500).json({error: 'Error en la conexion'});
            }
            res.status(201).json(newUser);
        })
    });
});

app.put('/users/:id', (req, res) => {
    const userId = parseInt(req.params.id, 10);
    const updatedUser = req.body;

    fs.readFile(usersFilePath, 'utf-8', (err, data) => {
        if(err) {
            return res.status(500).json({error: 'Error en la conexion'});
        }

        let users = JSON.parse(data);

        const validation = validatedUser(updatedUser, users);
        if(!validation.isValid) {
            return res.status(400).json({erro: validation.error});
        }

        users = users.map(user => user.id === userId ? { ...user, ...updatedUser } : user);

        fs.writeFile(usersFilePath, JSON.stringify(users, null, 2), (err) => {
            if (err) {
                return res.status(500).json({error: 'Error al actualizar el usuario'});
            }
            res.status(201).json({message: 'Usuario actualizado'});
        });
    });
});

app.delete('/users/:id', (req, res) => {
    const userId = parseInt(req.params.id, 10);
    fs.readFile(usersFilePath, 'utf-8', (err, data) => {
        if(err){
            return res.status.apply(500).json({error: 'Error en la conexion'})
        }

        let users = JSON.parse(data);
        users = users.filter(user => user.id !== userId);
        fs.writeFile(usersFilePath, JSON.stringify(users, null, 2), (err) => {
            if(err) {
                return res.status(500).json({message: 'Error al eliminar usuario'});
            }
            res.status(204).send();
        });
    });
});

app.get('/error', (req, res, next) => {
    next(new Error('Error intencional'));
});


// listen on port 3000
app.listen(PORT, () => {
    console.log(`Listen on port ${PORT}`)
});

