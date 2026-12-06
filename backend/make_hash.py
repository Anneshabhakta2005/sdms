# make_hash.py - prints a bcrypt hash for any password.
# Use:  python make_hash.py "MyPassword@1"
# Copy the printed text into schema.sql (password_hash column).
import sys
from auth_utils import hash_password

if len(sys.argv) < 2:
    print('Use: python make_hash.py "YourPassword@1"')
else:
    print(hash_password(sys.argv[1]))
