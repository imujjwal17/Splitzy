import Link from 'next/link'
import React from 'react'

function Signup() {
  return (
    <main className="p-4 flex items-center min-h-screen justify-center flex-col">
      <h1 className="text-3xl text-center font-serif mb-4">This is a Signup Page.</h1>
      <Link
      href="/dashboard"
      className="mt-4 px-4 py-2 my-4 bg-blue-500 text-white rounded hover:bg-blue-600"
      >
        Go to Dashboard
      </Link>
    </main>
  )
}

export default Signup