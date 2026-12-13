# Event Ticket Kata

## Admin account

New users default to the `user` role. To test admin features after registering
the first account in the default SQLite database, promote it with:

```sql
UPDATE users SET role = 'admin' WHERE id = (SELECT MIN(id) FROM users);
```

For a non-default database, run the same statement against the database
configured by `DATABASE_URL`.