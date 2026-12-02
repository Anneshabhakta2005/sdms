# Prints a bcrypt hash for any password.
# Use it to make your own seed data for schema.sql.
# Run:  python make_hash.py

import bcrypt

password = input("Type a password: ")

# bcrypt works with bytes, so we use .encode() and .decode()
hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt())
print(hashed.decode())
