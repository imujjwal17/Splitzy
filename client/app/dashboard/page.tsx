import React from 'react'
import Image from 'next/image'
function Dashboard() {
  return (
    <div>
        <section className='bg-[#121217] w-[250px] h-[100vh]'>
            <div className='flex text-center items-center px-4 py-4'>
            <Image 
            src="/logo_.png"
            width={55}
            height={30}
            alt="Logo"
            />
            <h1 className='text-2xl'>Splitzy</h1>
            </div>
        </section>
    </div>
  )
}

export default Dashboard