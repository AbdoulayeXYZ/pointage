// Temporary test authentication helper
// Use this for testing workspace creation without full auth setup

export const TEST_USER = {
  id: 'edaed609-17c5-4179-a6ff-db16f7921298', // The existing admin user ID
  email: 'admin@artbeau.com'
}

export const TEST_PROFILE = {
  id: 'edaed609-17c5-4179-a6ff-db16f7921298',
  company_id: 'b2e40a53-30b8-4d51-8b49-fe09d69faa89', // Art Beau company ID
  email: 'admin@artbeau.com',
  role: 'admin',
  first_name: 'Admin',
  last_name: 'Test',
  is_active: true
}

// Mock auth context for testing
export const createMockAuthContext = () => ({
  user: TEST_USER,
  profile: TEST_PROFILE,
  loading: false,
  error: null
})
