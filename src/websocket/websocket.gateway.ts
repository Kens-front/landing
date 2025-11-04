import { AppGateway } from "src/app.gateway";
import { Global, Module } from "@nestjs/common";

@Global()
@Module({
  providers: [AppGateway],
  exports: [AppGateway]
})
export class GatewyModul {

}
  