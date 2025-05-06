import React from 'react'

const CardWrapper = ({children , classname =""}:{children:React.ReactNode; classname?:string})=>{
  return (
    <div className={`rounded-xl p-4 shadow-md ${classname}`}>
        {children}
    </div>
  )
}

export default CardWrapper