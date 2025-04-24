import React from 'react'

const CardWrapper = ({children , classname =""}:{children:React.ReactNode; classname?:string})=>{
  return (
    <div className={`bg-[#1c1c1e] rounded-xl p-4 shadow-md ${classname}`}>
        {children}
    </div>
  )
}

export default CardWrapper