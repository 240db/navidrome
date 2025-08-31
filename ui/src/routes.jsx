import React from 'react'
import { Route } from 'react-router-dom'
import Personal from './personal/Personal'
import Visualizer from './visualizer/Visualizer'

const routes = [
  <Route exact path="/personal" render={() => <Personal />} key={'personal'} />,
  <Route exact path="/visualizer" render={() => <Visualizer />} key={'visualizer'} />,
]

export default routes
