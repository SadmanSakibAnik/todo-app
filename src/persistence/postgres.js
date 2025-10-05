const waitPort = require('wait-port');
const fs = require('fs');
const { Pool } = require('pg');

const {
    PGHOST: HOST,
    PGHOST_FILE: HOST_FILE,
    PGUSER: USER,
    PGUSER_FILE: USER_FILE,
    PGPASSWORD: PASSWORD,
    PGPASSWORD_FILE: PASSWORD_FILE,
    PGDATABASE: DB,
    PGDATABASE_FILE: DB_FILE,
} = process.env;

let pool;

async function init() {
    const host = HOST_FILE ? fs.readFileSync(HOST_FILE, 'utf8').trim() : HOST;
    const user = USER_FILE ? fs.readFileSync(USER_FILE, 'utf8').trim() : USER;
    const password = PASSWORD_FILE ? fs.readFileSync(PASSWORD_FILE, 'utf8').trim() : PASSWORD;
    const database = DB_FILE ? fs.readFileSync(DB_FILE, 'utf8').trim() : DB;

    await waitPort({ host, port: 5432 });

    pool = new Pool({
        host,
        user,
        password,
        database,
    });

    await pool.query(
        'CREATE TABLE IF NOT EXISTS todo_items (id UUID PRIMARY KEY, name TEXT, completed BOOLEAN)',
    );

    console.log(`✅ Connected to PostgreSQL db at host ${host}`);
}

async function teardown() {
    await pool.end();
}

async function getItems() {
    const { rows } = await pool.query('SELECT * FROM todo_items');
    return rows;
}

async function getItem(id) {
    const { rows } = await pool.query('SELECT * FROM todo_items WHERE id = $1', [id]);
    return rows[0];
}

async function storeItem(item) {
    await pool.query(
        'INSERT INTO todo_items (id, name, completed) VALUES ($1, $2, $3)',
        [item.id, item.name, item.completed],
    );
}

async function updateItem(id, item) {
    await pool.query(
        'UPDATE todo_items SET name = $1, completed = $2 WHERE id = $3',
        [item.name, item.completed, id],
    );
}

async function removeItem(id) {
    await pool.query('DELETE FROM todo_items WHERE id = $1', [id]);
}

module.exports = {
    init,
    teardown,
    getItems,
    getItem,
    storeItem,
    updateItem,
    removeItem,
};
