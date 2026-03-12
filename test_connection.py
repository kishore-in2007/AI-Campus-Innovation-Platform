#!/usr/bin/env python3
"""
Test script for the connection API endpoint
"""
import requests
import json

# Test data
BASE_URL = "http://localhost:5000"

def test_connection():
    """Test the connection endpoint"""
    print("Testing connection endpoint...")
    
    # First get a real user email from the profile test
    try:
        response = requests.get(f"{BASE_URL}/api/network/users/1", timeout=5)
        if response.status_code == 200:
            user_data = response.json()
            real_email = user_data.get('email')
            print(f"Using real user email: {real_email}")
            
            # Test connection request with real user
            connection_data = {
                "currentEmail": real_email,
                "targetId": 2  # Assuming user with ID 2 exists
            }
        else:
            # Fallback to test email
            connection_data = {
                "currentEmail": "test@example.com",
                "targetId": 2
            }
    except:
        connection_data = {
            "currentEmail": "test@example.com",
            "targetId": 2
        }
    
    try:
        response = requests.post(
            f"{BASE_URL}/api/network/connections",
            headers={"Content-Type": "application/json"},
            json=connection_data,
            timeout=5
        )
        
        print(f"Request data: {connection_data}")
        print(f"Status Code: {response.status_code}")
        print(f"Response Headers: {dict(response.headers)}")
        print(f"Response Body: {response.text}")
        
        if response.status_code == 200 or response.status_code == 201:
            print("✅ Connection request successful!")
            return True
        else:
            print("❌ Connection request failed!")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Network error: {e}")
        return False
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        return False

def test_user_profile():
    """Test getting a user profile"""
    print("\nTesting user profile endpoint...")
    
    try:
        response = requests.get(
            f"{BASE_URL}/api/network/users/1?currentEmail=test@example.com",
            timeout=5
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response Body: {response.text}")
        
        if response.status_code == 200:
            print("✅ User profile request successful!")
            return True
        else:
            print("❌ User profile request failed!")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Network error: {e}")
        return False
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        return False

if __name__ == "__main__":
    print("🧪 Testing Campus Platform Connection API")
    print("=" * 50)
    
    # Test endpoints
    profile_ok = test_user_profile()
    connection_ok = test_connection()
    
    print("\n" + "=" * 50)
    print("📊 Test Results:")
    print(f"User Profile: {'✅ PASS' if profile_ok else '❌ FAIL'}")
    print(f"Connection: {'✅ PASS' if connection_ok else '❌ FAIL'}")
    
    if profile_ok and connection_ok:
        print("\n🎉 All tests passed!")
    else:
        print("\n💥 Some tests failed. Check the backend logs for details.")
