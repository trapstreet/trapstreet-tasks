"""Print the CloudFormation template for this version of the public fixture."""
import base64
import json
from pathlib import Path
import subprocess
import zlib

HERE = Path(__file__).resolve().parent
CASES = subprocess.check_output(["node", "--input-type=module", "-e",
    "import {cases} from './cases.mjs'; console.log(JSON.stringify(cases))"], cwd=HERE)
data = base64.b64encode(zlib.compress(CASES)).decode()
source = f'import json,zlib,base64\nCASES=json.loads(zlib.decompress(base64.b64decode("{data}")))\n'
source += (HERE / "handler.py").read_text()


def ref(name):
    return {"Ref":name}


def attr(name, key):
    return {"Fn::GetAtt":[name,key]}


def resource(kind, **properties):
    return {"Type":"AWS::"+kind,"Properties":properties}


role = resource("IAM::Role", AssumeRolePolicyDocument={"Version":"2012-10-17","Statement":[{
    "Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]},
    ManagedPolicyArns=[{"Fn::Sub":"arn:${AWS::Partition}:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"}],
    Policies=[{"PolicyName":"WorkspaceState","PolicyDocument":{"Version":"2012-10-17","Statement":[
       {"Effect":"Allow","Action":["dynamodb:GetItem","dynamodb:PutItem","dynamodb:UpdateItem"],"Resource":attr("Sessions","Arn")},
       {"Effect":"Allow","Action":"kms:Sign","Resource":attr("Key","Arn")}]}}])
resources = {
  "Sessions":resource("DynamoDB::Table",BillingMode="PAY_PER_REQUEST",
     AttributeDefinitions=[{"AttributeName":"sid","AttributeType":"S"}],
     KeySchema=[{"AttributeName":"sid","KeyType":"HASH"}],
     TimeToLiveSpecification={"AttributeName":"expires","Enabled":True}),
  "Key":resource("KMS::Key",KeySpec="RSA_2048",KeyUsage="SIGN_VERIFY",
     KeyPolicy={"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":{"Fn::Sub":"arn:${AWS::Partition}:iam::${AWS::AccountId}:root"}},"Action":"kms:*","Resource":"*"}]}),
  "Role":role,
  "Handler":resource("Lambda::Function", Runtime="python3.13",Handler="index.handler",Timeout=8,MemorySize=256,
      Role=attr("Role","Arn"),Code={"ZipFile":source}, Environment={"Variables":{"SESSIONS":ref("Sessions"),"SIGNING_KEY":ref("Key")}}),
  "Logs":resource("Logs::LogGroup",LogGroupName={"Fn::Sub":"/aws/lambda/${Handler}"},RetentionInDays=14),
  "Api":resource("ApiGatewayV2::Api",Name="trapstreet-browser-workflows-v1",ProtocolType="HTTP"),
  "Integration":resource("ApiGatewayV2::Integration",ApiId=ref("Api"),IntegrationType="AWS_PROXY",
      IntegrationUri=attr("Handler","Arn"),PayloadFormatVersion="2.0"),
  "Route":resource("ApiGatewayV2::Route",ApiId=ref("Api"),RouteKey="$default",
      Target={"Fn::Join":["/",["integrations",ref("Integration")]]}),
  "Stage":resource("ApiGatewayV2::Stage",ApiId=ref("Api"),StageName="$default",AutoDeploy=True,
      DefaultRouteSettings={"ThrottlingBurstLimit":60,"ThrottlingRateLimit":30}),
  "Invoke":resource("Lambda::Permission",Action="lambda:InvokeFunction",FunctionName=ref("Handler"),
      Principal="apigateway.amazonaws.com",SourceArn={"Fn::Sub":"arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/*"})
}
resources["Key"]["DeletionPolicy"] = "Retain"
resources["Key"]["UpdateReplacePolicy"] = "Retain"
print(json.dumps({"AWSTemplateFormatVersion":"2010-09-09","Resources":resources,
      "Outputs":{"Origin":{"Value":attr("Api","ApiEndpoint")},"VerificationKey":{"Value":ref("Key")}}}))
