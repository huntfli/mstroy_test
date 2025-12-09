import { ModuleRegistry } from 'ag-grid-community'
import { ClientSideRowModelModule, TreeDataModule, ValidationModule } from 'ag-grid-enterprise'

ModuleRegistry.registerModules([TreeDataModule, ClientSideRowModelModule, ValidationModule])

export {}
