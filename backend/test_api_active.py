import urllib.request
import urllib.error
import json

def test_api():
    try:
        url = "http://35.171.2.199:8000/"
        print(f"Connecting to {url}...")
        with urllib.request.urlopen(url, timeout=3) as r:
            print(f"Status: {r.getcode()}")
            print(f"Response: {r.read().decode('utf-8')[:200]}")
    except urllib.error.HTTPError as e:
        print(f"HTTPError: {e.code} {e.reason}")
        print(e.read().decode('utf-8')[:200])
    except Exception as e:
        print(f"Connection failed: {e}")

if __name__ == "__main__":
    test_api()
